package com.recruitment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.Valid;
import java.util.List;

public class ProfileDtos {
    public record CandidateProfile(
            @NotBlank String name, @NotBlank String email, String phone, String location,
            String education, Integer graduationYear, String skills, String experience,
            @Min(0) @Max(10) Integer experienceYears,
            String professionalSummary, String resumePath, String photoPath, String resumeFileName,
            Double latitude, Double longitude, List<@Valid CandidateEducationEntry> educationHistory) {}
    public record CandidateEducationEntry(
            @Pattern(regexp="TENTH|INTERMEDIATE|DIPLOMA|DEGREE|BTECH|MCA|MBA|UNDERGRADUATE|POSTGRADUATE|DOCTORATE|OTHER") String level,
            @Size(max=180) String qualification, @Size(max=240) String institution,
            @Min(1900) @Max(2100)
                                          Integer graduationYear,
            @Size(max=180) String course, @Size(max=180) String specialization,
            @Pattern(regexp="FULL_TIME|PART_TIME|DISTANCE") String courseType,
            @Min(1900) @Max(2100) Integer startYear, @Min(1900) @Max(2100) Integer endYear,
            @Pattern(regexp="PERCENTAGE|CGPA|GPA|GRADES|OTHER") String gradingSystem) {
        public CandidateEducationEntry(String level, String qualification, String institution, Integer graduationYear) {
            this(level, qualification, institution, graduationYear, null, null, null, null, null, null);
        }
    }
    public record RecruiterProfile(
            @NotBlank String name, @NotBlank String email, String phone,
            @NotBlank @Size(max=150) String companyName, String companyDescription,
            String companyWebsite, String companyLocation, String photoPath) {}
}
