package com.recruitment.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
public class CandidateEducation {
    @Column(name="education_level", nullable=false, length=32)
    private String level;
    @Column(name="qualification", length=180)
    private String qualification;
    @Column(name="institution", length=240)
    private String institution;
    @Column(name="graduation_year")
    private Integer graduationYear;

    protected CandidateEducation() {}

    public CandidateEducation(String level, String qualification, String institution, Integer graduationYear) {
        this.level = level;
        this.qualification = qualification;
        this.institution = institution;
        this.graduationYear = graduationYear;
    }

    public String getLevel() { return level; }
    public void setLevel(String level) { this.level = level; }
    public String getQualification() { return qualification; }
    public void setQualification(String qualification) { this.qualification = qualification; }
    public String getInstitution() { return institution; }
    public void setInstitution(String institution) { this.institution = institution; }
    public Integer getGraduationYear() { return graduationYear; }
    public void setGraduationYear(Integer graduationYear) { this.graduationYear = graduationYear; }
}
