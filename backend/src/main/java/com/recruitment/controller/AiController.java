package com.recruitment.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.recruitment.ai.AiService;
import com.recruitment.dto.InterviewQuestionResponse;
import com.recruitment.dto.JobMatchResponse;
import com.recruitment.dto.ResumeAnalysisResponse;
import com.recruitment.dto.ResumeImprovementResponse;
import com.recruitment.entity.*;
import com.recruitment.repository.*;
import com.recruitment.service.FileStorageService;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.security.core.Authentication;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

@RestController @RequestMapping("/api/ai") @PreAuthorize("hasRole('CANDIDATE')")
public class AiController {
    private final AiService ai; private final CandidateRepository candidates;
    private final UserRepository users; private final JobRepository jobs;
    private final ResumeAnalysisRepository analyses; private final JobMatchRepository matches;
    private final InterviewQuestionRepository interviewQuestions; private final ResumeImprovementRepository improvements;
    private final FileStorageService fileStorage;
    public AiController(AiService ai,CandidateRepository candidates,UserRepository users,JobRepository jobs,
                       ResumeAnalysisRepository analyses,JobMatchRepository matches,
                       InterviewQuestionRepository interviewQuestions,ResumeImprovementRepository improvements,
                       FileStorageService fileStorage){
        this.ai=ai;this.candidates=candidates;this.users=users;this.jobs=jobs;this.analyses=analyses;
        this.matches=matches;this.interviewQuestions=interviewQuestions;this.improvements=improvements;
        this.fileStorage=fileStorage;
    }
    private Candidate candidate(Authentication auth){return candidates.findByUser(users.findByEmail(auth.getName()).orElseThrow()).orElseThrow();}
    @PostMapping("/resume/analyze")
    public JsonNode analyze(@RequestParam(required=false) MultipartFile file,Authentication auth)throws Exception{
        Candidate c=candidate(auth); String text;
        if(file!=null){try(PDDocument doc=Loader.loadPDF(file.getBytes())){text=new PDFTextStripper().getText(doc);}
        }else if(c.getResumePath()!=null){try(PDDocument doc=Loader.loadPDF(fileStorage.read(c.getResumePath()))){text=new PDFTextStripper().getText(doc);}
        }else throw new IllegalArgumentException("Upload a PDF resume first");
        JsonNode result=ai.analyzeResume(text);
        if (!result.isObject()) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "The AI provider returned an invalid resume analysis response.");
        }
        JsonNode detectedSkills=result.path("technicalSkills");
        if (detectedSkills.isMissingNode() || detectedSkills.isNull() || detectedSkills.isEmpty()) {
            detectedSkills=result.path("skills");
        }
        String mergedSkills=mergeSkills(c.getSkills(), detectedSkills);
        boolean profileChanged = updateProfileFromAnalysis(c, result);
        if (!mergedSkills.equals(c.getSkills() == null ? "" : c.getSkills())) {
            c.setSkills(mergedSkills);
            profileChanged = true;
        }
        if (profileChanged) {
            c.setSkills(mergedSkills);
            candidates.save(c);
        }
        ResumeAnalysis analysis=analyses.findFirstByCandidateOrderByAnalyzedAtDesc(c).orElseGet(ResumeAnalysis::new);
        analysis.setCandidate(c);
        JsonNode score=result.path("resumeQualityScore");
        if (!score.isNumber()) score=result.path("atsScore");
        if (!score.isNumber()) score=result.path("score");
        if (!score.isNumber()) score=result.path("resume_quality_score");
        if(score.isNumber()) analysis.setResumeScore(Math.max(0,Math.min(100,score.asInt())));
        analysis.setExtractedSkills(firstText(result,"technicalSkills","skills"));
        analysis.setStrengths(firstText(result,"strengths","keyStrengths"));
        analysis.setWeaknesses(firstText(result,"weaknesses","areasForImprovement"));
        analysis.setSuggestions(firstText(result,"recommendedImprovements","improvements","recommendations"));
        analyses.save(analysis);
        ObjectNode response=((ObjectNode) result).deepCopy();
        response.put("profileSkills", mergedSkills);
        return response;
    }

    private boolean updateProfileFromAnalysis(Candidate candidate, JsonNode result) {
        boolean changed = false;
        String phone = trimToNull(text(result.path("phone")), 80);
        if (isBlank(candidate.getPhone()) && !isBlank(phone)) {
            candidate.setPhone(phone);
            changed = true;
        }

        String location = trimToNull(text(result.path("location")), 255);
        if (isBlank(candidate.getLocation()) && !isBlank(location)) {
            candidate.setLocation(location);
            changed = true;
        }

        String summary = text(result.path("professionalSummary"));
        if (isBlank(candidate.getProfessionalSummary()) && !isBlank(summary)) {
            candidate.setProfessionalSummary(summary.trim());
            changed = true;
        }

        String experience = joinTextArray(result.path("workExperience"));
        if (isBlank(candidate.getExperience()) && !isBlank(experience)) {
            candidate.setExperience(experience);
            changed = true;
        }

        Integer experienceYears = parseExperienceYears(result.path("experienceYears"));
        if (candidate.getExperienceYears() == null && experienceYears != null) {
            candidate.setExperienceYears(experienceYears);
            changed = true;
        }

        List<CandidateEducation> mergedEducation = mergeEducationHistory(
                existingEducationHistory(candidate), result.path("educationHistory"));
        mergedEducation = mergeEducationHistory(mergedEducation, result.path("education"));
        if (!sameEducationHistory(candidate.getEducationHistory(), mergedEducation)) {
            candidate.setEducationHistory(mergedEducation);
            changed = true;
        }
        CandidateEducation highest = highestEducation(mergedEducation);
        if (isBlank(candidate.getEducation()) && highest != null) {
            String qualification = firstNonBlank(highest.getQualification(), highest.getInstitution());
            if (!isBlank(qualification)) {
                candidate.setEducation(qualification);
                changed = true;
            }
        }
        Integer latestGraduationYear = latestGraduationYear(mergedEducation);
        if (candidate.getGraduationYear() == null && latestGraduationYear != null) {
            candidate.setGraduationYear(latestGraduationYear);
            changed = true;
        }
        return changed;
    }

    private List<CandidateEducation> mergeEducationHistory(List<CandidateEducation> existing, JsonNode analyzed) {
        Map<String, CandidateEducation> byLevel = new LinkedHashMap<>();
        for (CandidateEducation entry : existing) {
            byLevel.put(entry.getLevel(), new CandidateEducation(entry.getLevel(), entry.getQualification(),
                    entry.getInstitution(), entry.getGraduationYear(), entry.getCourse(), entry.getSpecialization(),
                    entry.getCourseType(), entry.getStartYear(), entry.getEndYear(), entry.getGradingSystem()));
        }
        if (analyzed != null && analyzed.isArray()) analyzed.forEach(entry -> mergeEducationEntry(byLevel, entry));
        else if (analyzed != null && analyzed.isTextual()) mergeEducationEntry(byLevel, analyzed);
        return new ArrayList<>(byLevel.values());
    }

    private void mergeEducationEntry(Map<String, CandidateEducation> byLevel, JsonNode entry) {
        String rawValue = entry.isTextual() ? text(entry) : "";
        String qualification = trimToNull(entry.isObject()
                ? firstNonBlank(text(entry.path("qualification")), text(entry.path("degree")))
                : rawValue, 180);
        String institution = entry.isObject() ? trimToNull(text(entry.path("institution")), 240) : null;
        String levelValue = entry.isObject() ? text(entry.path("level")) : "";
        if (isBlank(levelValue)) levelValue = firstNonBlank(qualification, rawValue);
        String yearValue = entry.isObject()
                ? firstNonBlank(text(entry.path("graduationYear")), text(entry.path("year")))
                : rawValue;
        Integer year = parseGraduationYear(yearValue);
        if (qualification == null && institution == null && year == null) return;

        String level = educationLevel(levelValue);
        CandidateEducation current = byLevel.get(level);
        if (current == null) {
            byLevel.put(level, new CandidateEducation(level, qualification, institution, year));
            return;
        }
        if (isBlank(current.getQualification())) current.setQualification(qualification);
        if (isBlank(current.getInstitution())) current.setInstitution(institution);
        if (current.getGraduationYear() == null) current.setGraduationYear(year);
    }

    private List<CandidateEducation> existingEducationHistory(Candidate candidate) {
        if (!candidate.getEducationHistory().isEmpty()
                || isBlank(candidate.getEducation())) return candidate.getEducationHistory();
        return List.of(new CandidateEducation(educationLevel(candidate.getEducation()), candidate.getEducation(),
                null, candidate.getGraduationYear()));
    }

    private boolean sameEducationHistory(List<CandidateEducation> first, List<CandidateEducation> second) {
        if (first.size() != second.size()) return false;
        for (int index = 0; index < first.size(); index++) {
            CandidateEducation left = first.get(index);
            CandidateEducation right = second.get(index);
            if (!java.util.Objects.equals(left.getLevel(), right.getLevel())
                    || !java.util.Objects.equals(left.getQualification(), right.getQualification())
                    || !java.util.Objects.equals(left.getInstitution(), right.getInstitution())
                    || !java.util.Objects.equals(left.getGraduationYear(), right.getGraduationYear())
                    || !java.util.Objects.equals(left.getCourse(), right.getCourse())
                    || !java.util.Objects.equals(left.getSpecialization(), right.getSpecialization())
                    || !java.util.Objects.equals(left.getCourseType(), right.getCourseType())
                    || !java.util.Objects.equals(left.getStartYear(), right.getStartYear())
                    || !java.util.Objects.equals(left.getEndYear(), right.getEndYear())
                    || !java.util.Objects.equals(left.getGradingSystem(), right.getGradingSystem())) return false;
        }
        return true;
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

    private String educationLevel(String value) {
        String explicitLevel = value.trim().toUpperCase(Locale.ROOT).replace(' ', '_');
        if (List.of("TENTH", "INTERMEDIATE", "DIPLOMA", "DEGREE", "BTECH", "MCA", "MBA",
                "UNDERGRADUATE", "POSTGRADUATE", "DOCTORATE", "OTHER").contains(explicitLevel)) {
            return explicitLevel;
        }
        String level = value.toLowerCase(Locale.ROOT);
        String normalized = level.replaceAll("[^a-z0-9]+", " ").trim();
        if (normalized.contains("10th") || normalized.contains("class 10") || normalized.contains("grade 10")
                || (normalized.contains("class x") && !normalized.contains("class xii"))
                || (normalized.contains("secondary") && !normalized.contains("higher secondary")
                && !normalized.contains("senior secondary")) || normalized.contains("ssc")
                || normalized.contains("matric")) return "TENTH";
        if (normalized.contains("intermediate") || normalized.contains("12th") || normalized.contains("class 12")
                || normalized.contains("grade 12") || normalized.contains("class xii")
                || normalized.contains("higher secondary") || normalized.contains("senior secondary")
                || normalized.contains("hsc") || normalized.contains("puc")) return "INTERMEDIATE";
        if (normalized.contains("diploma") || normalized.contains("iti")) return "DIPLOMA";
        if (normalized.contains("phd") || normalized.contains("doctor")) return "DOCTORATE";
        if (normalized.contains("mca")) return "MCA";
        if (normalized.contains("mba")) return "MBA";
        if (normalized.contains("b tech") || normalized.contains("btech")) return "BTECH";
        if (normalized.contains("postgraduate") || normalized.contains("post graduate") || normalized.contains("master")
                || normalized.contains("m tech")
                || normalized.contains("m e")) return "POSTGRADUATE";
        if (normalized.equals("degree")) return "DEGREE";
        if (normalized.contains("bachelor") || normalized.contains("undergraduate") || normalized.contains("degree")
                || normalized.contains("b e")
                || normalized.contains("bca") || normalized.contains("bba") || normalized.contains("b sc")
                || normalized.contains("b com") || normalized.contains("b a")) return "DEGREE";
        return "OTHER";
    }

    private Integer parseGraduationYear(String value) {
        java.util.regex.Matcher matcher = java.util.regex.Pattern.compile("(?:19|20)\\d{2}").matcher(value);
        if (!matcher.find()) return null;
        int year = Integer.parseInt(matcher.group());
        return year <= java.time.Year.now().getValue() + 10 ? year : null;
    }

    private Integer parseExperienceYears(JsonNode node) {
        String value = text(node).trim();
        if (value.isEmpty()) return null;
        java.util.regex.Matcher matcher = java.util.regex.Pattern.compile("\\d{1,2}").matcher(value);
        if (!matcher.find()) return null;
        int years = Integer.parseInt(matcher.group());
        return Math.min(years, 10);
    }

    private String joinTextArray(JsonNode node) {
        if (node == null || !node.isArray()) return "";
        List<String> entries = new ArrayList<>();
        node.forEach(value -> {
            String text = text(value);
            if (!text.isBlank()) entries.add(text.trim());
        });
        return String.join("\n", entries);
    }

    private String text(JsonNode node) {
        return node == null || node.isNull() || node.isMissingNode() ? "" : node.asText("");
    }

    private String firstNonBlank(String first, String second) {
        return !isBlank(first) ? first : second;
    }

    private String trimToNull(String value, int maxLength) {
        if (isBlank(value)) return null;
        String trimmed = value.trim();
        return trimmed.length() > maxLength ? trimmed.substring(0, maxLength) : trimmed;
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private String mergeSkills(String existingSkills, JsonNode analyzedSkills) {
        Map<String, String> skills = new LinkedHashMap<>();
        addSkillText(skills, existingSkills);
        collectSkills(skills, analyzedSkills);
        return String.join(", ", skills.values());
    }

    private void collectSkills(Map<String, String> skills, JsonNode node) {
        if (node == null || node.isNull() || node.isMissingNode()) return;
        if (node.isArray()) {
            node.forEach(item -> collectSkills(skills, item));
        } else if (node.isObject()) {
            node.fields().forEachRemaining(entry -> collectSkills(skills, entry.getValue()));
        } else if (node.isTextual()) {
            addSkillText(skills, node.asText());
        }
    }

    private void addSkillText(Map<String, String> skills, String value) {
        if (value == null || value.isBlank()) return;
        for (String item : value.split("[,;\\r\\n]+")) {
            String skill = item.trim();
            if (!skill.isBlank()) skills.putIfAbsent(skill.toLowerCase(Locale.ROOT), skill);
        }
    }
    @PostMapping("/job-match/{jobId}")
    public JsonNode match(@PathVariable Long jobId,Authentication auth)throws Exception{
        Candidate c=candidate(auth); Job j=jobs.findById(jobId).orElseThrow();
        if(c.getResumePath()==null)throw new IllegalArgumentException("Upload a PDF resume first");
        try(PDDocument doc=Loader.loadPDF(fileStorage.read(c.getResumePath()))){
            String text=new PDFTextStripper().getText(doc);
            JsonNode result=ai.matchResumeWithJob(text,jobMatchContext(j));
            JsonNode score=result.path("overallMatchPercentage");
            if(!score.isIntegralNumber()||score.asInt()<0||score.asInt()>100)
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "The AI provider returned an invalid job-match percentage. Please try again.");
            JobMatch match=new JobMatch();match.setCandidate(c);match.setJob(j);
            match.setMatchScore(score.asInt());
            match.setMatchingSkills(asText(result.path("matchingSkills")));
            match.setMissingSkills(asText(result.path("missingSkills")));
            match.setRecommendations(asText(result.path("recommendations")));
            matches.save(match);
            return result;
        }
    }
    @PostMapping("/resume/improve")
    public JsonNode improve(@RequestParam(required=false) Long jobId,Authentication auth)throws Exception{
        Candidate c=candidate(auth); if(c.getResumePath()==null)throw new IllegalArgumentException("Upload a PDF resume first");
        Job j=jobId==null?null:jobs.findById(jobId).orElse(null);
        try(PDDocument doc=Loader.loadPDF(fileStorage.read(c.getResumePath()))){
            String text=new PDFTextStripper().getText(doc);
            JsonNode result=ai.improveResume(text,j==null?"General career improvement":j.getDescription());
            ResumeImprovement improvement=new ResumeImprovement();improvement.setCandidate(c);
            improvement.setOriginalContent(text);improvement.setImprovedContent(improvedText(result));
            improvements.save(improvement);
            return result;
        }
    }
    @PostMapping("/resume/latex")
    public JsonNode latex(@RequestParam(defaultValue="classic") String template,
                          @RequestParam(required=false) Long jobId, Authentication auth) throws Exception {
        Candidate c=candidate(auth);
        if(c.getResumePath()==null) throw new IllegalArgumentException("Upload a PDF resume first");
        Job j=jobId==null?null:jobs.findById(jobId).orElse(null);
        try(PDDocument doc=Loader.loadPDF(fileStorage.read(c.getResumePath()))) {
            String text=new PDFTextStripper().getText(doc);
            return ai.generateLatexResume(text,j==null?"General career improvement":j.getDescription(),template);
        }
    }
    @PostMapping("/interview/generate")
    public JsonNode questions(@RequestParam Long jobId,@RequestParam(defaultValue="Mixed") String category,@RequestParam(defaultValue="Intermediate") String difficulty,@RequestParam(defaultValue="5") int count,Authentication auth)throws Exception{
        Candidate c=candidate(auth);Job j=jobs.findById(jobId).orElseThrow();
        if(count<1||count>20) throw new IllegalArgumentException("Question count must be between 1 and 20");
        String resume=c.getResumePath()==null?"Candidate skills: "+(c.getSkills()==null?"":c.getSkills()):extractResumeText(c);
        JsonNode result=ai.generateInterviewQuestions(resume,j.getDescription(),category,difficulty,count);
        JsonNode generated=result.path("questions");
        if(!generated.isArray()||generated.size()!=count)
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_GATEWAY,
                    "The AI provider returned "+(generated.isArray()?generated.size():0)+" of "+count+" interview questions. Please try again.");
        for(JsonNode item:generated){
            if(item.path("question").asText("").isBlank())
                throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_GATEWAY,
                        "The AI provider returned an incomplete interview question. Please try again.");
        }
        for(JsonNode item:generated){
            InterviewQuestion question=new InterviewQuestion();question.setCandidate(c);question.setJob(j);
            question.setQuestion(item.path("question").asText());
            question.setCategory(category);question.setDifficulty(difficulty);
            question.setSuggestedAnswer(item.path("suggestedAnswer").asText()+"\nFollow-ups: "+asText(item.path("followUpQuestions")));
            interviewQuestions.save(question);
        }
        return result;
    }
    @GetMapping("/interview/questions")
    public List<InterviewQuestionResponse> questionHistory(Authentication auth){
        return interviewQuestions.findByCandidate(candidate(auth)).stream().map(InterviewQuestionResponse::from).toList();
    }
    @GetMapping("/resume/analyses")
    public List<ResumeAnalysisResponse> analysisHistory(Authentication auth){
        return analyses.findByCandidate(candidate(auth)).stream().map(ResumeAnalysisResponse::from).toList();
    }
    @GetMapping("/job-matches")
    public List<JobMatchResponse> matchHistory(Authentication auth){
        return matches.findByCandidate(candidate(auth)).stream().map(JobMatchResponse::from).toList();
    }
    @GetMapping("/resume/improvements")
    public List<ResumeImprovementResponse> improvementHistory(Authentication auth){
        return improvements.findByCandidateOrderByCreatedAtDesc(candidate(auth)).stream().map(ResumeImprovementResponse::from).toList();
    }
    private String extractResumeText(Candidate candidate)throws Exception{
        try(PDDocument document=Loader.loadPDF(fileStorage.read(candidate.getResumePath()))){
            return new PDFTextStripper().getText(document);
        }
    }
    private String jobMatchContext(Job job) {
        return "Title: " + valueOrUnavailable(job.getTitle())
                + "\nRequired skills: " + valueOrUnavailable(job.getRequiredSkills())
                + "\nQualifications: " + valueOrUnavailable(job.getQualification())
                + "\nExperience: " + valueOrUnavailable(job.getExperience())
                + "\nDescription: " + valueOrUnavailable(job.getDescription());
    }
    private String valueOrUnavailable(String value) {
        return value == null || value.isBlank() ? "Not specified" : value;
    }
    private String asText(JsonNode node){return node==null||node.isMissingNode()||node.isNull()?"":node.isTextual()?node.asText():node.toString();}
    private String firstText(JsonNode result,String... keys) {
        for(String key:keys) {
            JsonNode value=result.path(key);
            if(!value.isMissingNode()&&!value.isNull()&&!value.isEmpty()) return asText(value);
        }
        return "";
    }
    private String improvedText(JsonNode result) {
        StringBuilder text=new StringBuilder();
        appendSection(text,"Professional summary",result.path("improvedProfessionalSummary"));
        appendSection(text,"Work experience",result.path("improvedWorkExperience"));
        appendSection(text,"Projects",result.path("improvedProjectDescriptions"));
        appendSection(text,"Skills",result.path("improvedTechnicalSkills"));
        appendSection(text,"Grammar corrections",result.path("grammarCorrections"));
        appendSection(text,"Suggested keywords (verify before adding)",result.path("missingKeywords"));
        appendSection(text,"Recommendations",result.path("recommendations"));
        return text.isEmpty()?result.toPrettyString():text.toString().trim();
    }
    private void appendSection(StringBuilder target,String title,JsonNode value) {
        if(value==null||value.isMissingNode()||value.isNull()||value.isEmpty()) return;
        target.append(title).append('\n');
        if(value.isArray()) value.forEach(item->target.append("• ").append(asText(item)).append('\n'));
        else if(value.isObject()) value.fields().forEachRemaining(entry->target.append(entry.getKey()).append(": ").append(asText(entry.getValue())).append('\n'));
        else target.append(asText(value)).append('\n');
        target.append('\n');
    }
}
