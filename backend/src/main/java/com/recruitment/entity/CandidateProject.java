package com.recruitment.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "candidate_projects")
public class CandidateProject {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "candidate_id", nullable = false)
    private Candidate candidate;

    @Column(nullable = false, length = 180)
    private String title;

    @Column(nullable = false, length = 24)
    private String taggedAs;

    @Column(nullable = false, length = 180)
    private String clientName;

    @Column(nullable = false, length = 20)
    private String status;

    @Column(length = 7)
    private String startDate;

    @Column(length = 7)
    private String endDate;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String description;

    @Column(length = 2048)
    private String liveDemoUrl;

    @Column(length = 2048)
    private String githubUrl;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public CandidateProject() {}

    public Long getId() { return id; }
    public Candidate getCandidate() { return candidate; }
    public void setCandidate(Candidate candidate) { this.candidate = candidate; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getTaggedAs() { return taggedAs; }
    public void setTaggedAs(String taggedAs) { this.taggedAs = taggedAs; }
    public String getClientName() { return clientName; }
    public void setClientName(String clientName) { this.clientName = clientName; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getStartDate() { return startDate; }
    public void setStartDate(String startDate) { this.startDate = startDate; }
    public String getEndDate() { return endDate; }
    public void setEndDate(String endDate) { this.endDate = endDate; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getLiveDemoUrl() { return liveDemoUrl; }
    public void setLiveDemoUrl(String liveDemoUrl) { this.liveDemoUrl = liveDemoUrl; }
    public String getGithubUrl() { return githubUrl; }
    public void setGithubUrl(String githubUrl) { this.githubUrl = githubUrl; }
    public Instant getCreatedAt() { return createdAt; }
}
