package com.recruitment.controller;

import com.recruitment.dto.ProfileDtos.CandidateProfile;
import com.recruitment.dto.ProfileDtos.CandidateEducationEntry;
import com.recruitment.entity.Candidate;
import com.recruitment.entity.CandidateEducation;
import com.recruitment.entity.User;
import com.recruitment.repository.CandidateRepository;
import com.recruitment.repository.UserRepository;
import com.recruitment.service.FileStorageService;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.CacheControl;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import javax.imageio.ImageIO;
import java.io.IOException;
import java.io.FileNotFoundException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.TimeUnit;

@RestController @RequestMapping("/api/candidates")
@PreAuthorize("hasRole('CANDIDATE') or hasRole('ADMIN')")
public class CandidateController {
    private static final Set<String> EDUCATION_LEVELS = Set.of(
            "TENTH", "INTERMEDIATE", "DIPLOMA", "DEGREE", "BTECH", "MCA", "MBA",
            "UNDERGRADUATE", "POSTGRADUATE", "DOCTORATE", "OTHER");
    private final UserRepository users;
    private final CandidateRepository candidates;
    private final FileStorageService fileStorage;

    public CandidateController(UserRepository users, CandidateRepository candidates, FileStorageService fileStorage) {
        this.users=users; this.candidates=candidates; this.fileStorage=fileStorage;
    }

    private Candidate current(Authentication authentication) {
        User user=users.findByEmail(authentication.getName()).orElseThrow();
        return candidates.findByUser(user).orElseGet(() -> candidates.save(candidateFor(user)));
    }
    private Candidate candidateFor(User user) { Candidate c=new Candidate(); c.setUser(user); return c; }

    @GetMapping("/profile")
    public CandidateProfile profile(Authentication authentication) {
        User user=users.findByEmail(authentication.getName()).orElseThrow();
        Candidate c=current(authentication);
        return new CandidateProfile(user.getName(), user.getEmail(), c.getPhone(), c.getLocation(),
                c.getEducation(), c.getGraduationYear(), c.getSkills(), c.getExperience(), c.getExperienceYears(),
                c.getProfessionalSummary(), c.getResumePath(), c.getPhotoPath(), c.getResumeFileName(), c.getLatitude(),
                c.getLongitude(), profileEducationHistory(c));
    }

    @PutMapping("/profile")
    public CandidateProfile updateProfile(@Valid @RequestBody CandidateProfile request, Authentication authentication) {
        User user=users.findByEmail(authentication.getName()).orElseThrow();
        Candidate c=current(authentication);
        user.setName(request.name()); users.save(user);
        c.setPhone(request.phone()); c.setLocation(request.location());
        if (request.educationHistory() == null) {
            c.setEducation(request.education());
            c.setGraduationYear(request.graduationYear());
        } else {
            List<CandidateEducation> history = toEducationHistory(request.educationHistory());
            c.setEducationHistory(history);
            CandidateEducation highest = highestEducation(history);
            c.setEducation(highest == null ? null : firstNonBlank(highest.getQualification(), highest.getInstitution()));
            c.setGraduationYear(latestGraduationYear(history));
        }
        c.setSkills(request.skills());
        c.setExperience(request.experience()); c.setProfessionalSummary(request.professionalSummary());
        c.setExperienceYears(request.experienceYears());
        c.setLatitude(request.latitude()); c.setLongitude(request.longitude());
        c=candidates.save(c);
        return profile(authentication);
    }

    private List<CandidateEducationEntry> profileEducationHistory(Candidate candidate) {
        if (!candidate.getEducationHistory().isEmpty()) {
            return candidate.getEducationHistory().stream()
                    .map(entry -> new CandidateEducationEntry(normalizeEducationLevel(entry), entry.getQualification(),
                            entry.getInstitution(), entry.getGraduationYear(), entry.getCourse(),
                            entry.getSpecialization(), entry.getCourseType(), entry.getStartYear(), entry.getEndYear(),
                            entry.getGradingSystem()))
                    .toList();
        }
        if (candidate.getEducation() == null || candidate.getEducation().isBlank()) return List.of();
        return List.of(new CandidateEducationEntry(inferEducationLevel(candidate.getEducation()),
                candidate.getEducation(), "", candidate.getGraduationYear()));
    }

    private String normalizeEducationLevel(CandidateEducation entry) {
        String details = firstNonBlank(entry.getCourse(), entry.getQualification());
        String normalized = details == null ? "" : details.toLowerCase(Locale.ROOT);
        if ("UNDERGRADUATE".equals(entry.getLevel())) {
            if (normalized.contains("b.tech") || normalized.contains("btech") || normalized.contains("b.e.")) return "BTECH";
            return "DEGREE";
        }
        if ("POSTGRADUATE".equals(entry.getLevel())) {
            if (normalized.contains("mca")) return "MCA";
            if (normalized.contains("mba")) return "MBA";
        }
        return entry.getLevel();
    }

    private List<CandidateEducation> toEducationHistory(List<CandidateEducationEntry> entries) {
        Map<String, CandidateEducation> byLevel = new LinkedHashMap<>();
        for (CandidateEducationEntry entry : entries) {
            if (entry == null || entry.level() == null) continue;
            String level = entry.level().trim().toUpperCase(Locale.ROOT);
            if (!EDUCATION_LEVELS.contains(level)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a supported education level.");
            }
            if (entry.graduationYear() != null
                    && (entry.graduationYear() < 1900 || entry.graduationYear() > 2100)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid graduation year.");
            }
            if ((entry.startYear() != null && (entry.startYear() < 1900 || entry.startYear() > 2100))
                    || (entry.endYear() != null && (entry.endYear() < 1900 || entry.endYear() > 2100))) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid education year.");
            }
            Integer startYear = entry.startYear();
            Integer endYear = entry.endYear() == null ? entry.graduationYear() : entry.endYear();
            if (startYear != null && endYear != null && endYear < startYear) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Education end year must be on or after the start year.");
            }
            String course = trimToNull(entry.course(), 180);
            String specialization = trimToNull(entry.specialization(), 180);
            String qualification = trimToNull(entry.qualification(), 180);
            if (qualification == null) qualification = firstNonBlank(course, specialization);
            String institution = trimToNull(entry.institution(), 240);
            Integer graduationYear = endYear == null ? entry.graduationYear() : endYear;
            String courseType = trimToNull(entry.courseType(), 32);
            String gradingSystem = trimToNull(entry.gradingSystem(), 40);
            if (qualification == null && institution == null && graduationYear == null && course == null
                    && specialization == null && courseType == null && startYear == null && endYear == null
                    && gradingSystem == null) continue;
            byLevel.put(level, new CandidateEducation(level, qualification, institution, graduationYear, course,
                    specialization, courseType, startYear, endYear, gradingSystem));
        }
        return new ArrayList<>(byLevel.values());
    }

    private CandidateEducation highestEducation(List<CandidateEducation> history) {
        List<String> order = List.of("OTHER", "TENTH", "INTERMEDIATE", "DIPLOMA",
                "UNDERGRADUATE", "DEGREE", "BTECH", "POSTGRADUATE", "MCA", "MBA", "DOCTORATE");
        return history.stream()
                .max(java.util.Comparator.comparingInt(entry -> order.indexOf(entry.getLevel())))
                .orElse(null);
    }

    private Integer latestGraduationYear(List<CandidateEducation> history) {
        return history.stream().map(CandidateEducation::getGraduationYear)
                .filter(java.util.Objects::nonNull).max(Integer::compareTo).orElse(null);
    }

    private String inferEducationLevel(String education) {
        String value = education.toLowerCase(Locale.ROOT);
        if (value.contains("10th") || value.contains("secondary") || value.contains("ssc")) return "TENTH";
        if (value.contains("intermediate") || value.contains("12th") || value.contains("higher secondary")
                || value.contains("hsc") || value.contains("puc")) return "INTERMEDIATE";
        if (value.contains("diploma") || value.contains("iti")) return "DIPLOMA";
        if (value.contains("phd") || value.contains("doctor")) return "DOCTORATE";
        if (value.contains("mca")) return "MCA";
        if (value.contains("mba")) return "MBA";
        if (value.contains("b.tech") || value.contains("btech")) return "BTECH";
        if (value.equals("degree")) return "DEGREE";
        if (value.contains("postgraduate") || value.contains("master")
                || value.contains("m.tech") || value.contains("m.e.")) return "POSTGRADUATE";
        if (value.contains("bachelor") || value.contains("undergraduate") || value.contains("degree")
                || value.contains("b.e.") || value.contains("bca") || value.contains("bba")
                || value.contains("b.sc") || value.contains("b.com") || value.contains("b.a.")) return "DEGREE";
        return "OTHER";
    }

    private String firstNonBlank(String first, String second) {
        return first != null && !first.isBlank() ? first : second;
    }

    private String trimToNull(String value, int maxLength) {
        if (value == null || value.isBlank()) return null;
        String trimmed = value.trim();
        return trimmed.length() > maxLength ? trimmed.substring(0, maxLength) : trimmed;
    }

    @GetMapping("/location")
    public java.util.Map<String,Object> location(Authentication authentication) {
        Candidate candidate=current(authentication);
        if(candidate.getLatitude()==null||candidate.getLongitude()==null)
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND,"Save your current location in your profile first");
        return java.util.Map.of("latitude",candidate.getLatitude(),"longitude",candidate.getLongitude(),"location",candidate.getLocation()==null?"":candidate.getLocation());
    }

    @PostMapping(value="/resume", consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<CandidateProfile> uploadResume(@RequestPart("file") MultipartFile file,
                                                         Authentication authentication) throws Exception {
        if (file.isEmpty()) throw new IllegalArgumentException("Resume file is required");
        if (!"application/pdf".equalsIgnoreCase(file.getContentType()))
            throw new IllegalArgumentException("Only PDF resumes are accepted");
        if (file.getSize() > 10 * 1024 * 1024) throw new IllegalArgumentException("Resume exceeds 10 MB");
        String path=fileStorage.store(file, "resumes", "raw");
        Candidate c=current(authentication);
        String previous=c.getResumePath();
        c.setResumePath(path);
        c.setResumeFileName(org.springframework.util.StringUtils.cleanPath(file.getOriginalFilename()==null?"resume.pdf":file.getOriginalFilename()));
        candidates.save(c);
        if (previous!=null && !previous.equals(path)) fileStorage.delete(previous);
        return ResponseEntity.ok(profile(authentication));
    }

    @GetMapping("/resume")
    public ResponseEntity<byte[]> downloadResume(Authentication authentication) throws Exception {
        Candidate c=current(authentication);
        if (c.getResumePath()==null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No resume is saved to this profile.");
        }
        try {
            byte[] bytes=fileStorage.read(c.getResumePath());
            return ResponseEntity.ok().contentType(MediaType.APPLICATION_PDF).body(bytes);
        } catch (FileNotFoundException exception) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "The saved resume file could not be found. Upload the PDF again.", exception);
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "File storage could not load the saved resume. Check Cloudinary settings and retry.", exception);
        }
    }

    @PostMapping(value="/photo", consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<CandidateProfile> uploadPhoto(@RequestPart("file") MultipartFile file,
                                                         Authentication authentication) throws IOException {
        if (file.isEmpty()) throw new IllegalArgumentException("Choose a profile photo first");
        if (file.getSize() > 5 * 1024 * 1024) throw new IllegalArgumentException("Profile photo exceeds 5 MB");

        String contentType=file.getContentType();
        if (!MediaType.IMAGE_JPEG_VALUE.equalsIgnoreCase(contentType)
                && !MediaType.IMAGE_PNG_VALUE.equalsIgnoreCase(contentType))
            throw new IllegalArgumentException("Only JPEG and PNG photos are accepted");
        try (InputStream input=file.getInputStream()) {
            if (ImageIO.read(input) == null) throw new IllegalArgumentException("The selected file is not a valid image");
        }

        Candidate candidate=current(authentication);
        String previous=candidate.getPhotoPath();
        String path=fileStorage.store(file, "photos", "image");
        candidate.setPhotoPath(path);
        candidates.save(candidate);
        if (previous != null && !previous.equals(path)) fileStorage.delete(previous);
        return ResponseEntity.ok(profile(authentication));
    }

    @GetMapping("/photo")
    public ResponseEntity<byte[]> downloadPhoto(Authentication authentication) {
        Candidate candidate=current(authentication);
        if (candidate.getPhotoPath()==null) return ResponseEntity.notFound().build();
        try {
            String contentType=fileStorage.contentType(candidate.getPhotoPath());
            return ResponseEntity.ok().cacheControl(CacheControl.maxAge(10, TimeUnit.MINUTES).cachePrivate())
                    .contentType(MediaType.parseMediaType(contentType))
                    .body(fileStorage.readPhoto(candidate.getPhotoPath()));
        } catch (FileNotFoundException exception) {
            candidate.setPhotoPath(null);
            candidates.save(candidate);
            return ResponseEntity.notFound().build();
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Could not load the saved profile photo. Check the file-storage settings or upload it again.", exception);
        }
    }
}
