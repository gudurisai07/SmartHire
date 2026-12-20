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
    @Column(name="course", length=180)
    private String course;
    @Column(name="specialization", length=180)
    private String specialization;
    @Column(name="course_type", length=32)
    private String courseType;
    @Column(name="start_year")
    private Integer startYear;
    @Column(name="end_year")
    private Integer endYear;
    @Column(name="grading_system", length=40)
    private String gradingSystem;

    protected CandidateEducation() {}

    public CandidateEducation(String level, String qualification, String institution, Integer graduationYear) {
        this(level, qualification, institution, graduationYear, null, null, null, null, null, null);
    }

    public CandidateEducation(
            String level, String qualification, String institution, Integer graduationYear,
            String course, String specialization, String courseType, Integer startYear, Integer endYear,
            String gradingSystem) {
        this.level = level;
        this.qualification = qualification;
        this.institution = institution;
        this.graduationYear = graduationYear;
        this.course = course;
        this.specialization = specialization;
        this.courseType = courseType;
        this.startYear = startYear;
        this.endYear = endYear;
        this.gradingSystem = gradingSystem;
    }

    public String getLevel() { return level; }
    public void setLevel(String level) { this.level = level; }
    public String getQualification() { return qualification; }
    public void setQualification(String qualification) { this.qualification = qualification; }
    public String getInstitution() { return institution; }
    public void setInstitution(String institution) { this.institution = institution; }
    public Integer getGraduationYear() { return graduationYear; }
    public void setGraduationYear(Integer graduationYear) { this.graduationYear = graduationYear; }
    public String getCourse() { return course; }
    public void setCourse(String course) { this.course = course; }
    public String getSpecialization() { return specialization; }
    public void setSpecialization(String specialization) { this.specialization = specialization; }
    public String getCourseType() { return courseType; }
    public void setCourseType(String courseType) { this.courseType = courseType; }
    public Integer getStartYear() { return startYear; }
    public void setStartYear(Integer startYear) { this.startYear = startYear; }
    public Integer getEndYear() { return endYear; }
    public void setEndYear(Integer endYear) { this.endYear = endYear; }
    public String getGradingSystem() { return gradingSystem; }
    public void setGradingSystem(String gradingSystem) { this.gradingSystem = gradingSystem; }
}
