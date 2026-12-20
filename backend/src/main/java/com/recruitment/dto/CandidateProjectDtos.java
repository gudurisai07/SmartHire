package com.recruitment.dto;

import com.recruitment.entity.CandidateProject;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public final class CandidateProjectDtos {
    private CandidateProjectDtos() {}

    public record ProjectRequest(
            @NotBlank @Size(max = 180) String title,
            @NotBlank @Pattern(regexp = "WORK|EDUCATION") String taggedAs,
            @NotBlank @Size(max = 180) String clientName,
            @NotBlank @Pattern(regexp = "IN_PROGRESS|FINISHED") String status,
            @Pattern(regexp = "|\\d{4}-(0[1-9]|1[0-2])") String startDate,
            @Pattern(regexp = "|\\d{4}-(0[1-9]|1[0-2])") String endDate,
            @NotBlank @Size(max = 10000) String description,
            @Size(max = 2048) String liveDemoUrl,
            @Size(max = 2048) String githubUrl
    ) {}

    public record ProjectResponse(
            Long id,
            String title,
            String taggedAs,
            String clientName,
            String status,
            String startDate,
            String endDate,
            String description,
            String liveDemoUrl,
            String githubUrl,
            Instant createdAt
    ) {
        public static ProjectResponse from(CandidateProject project) {
            return new ProjectResponse(
                    project.getId(),
                    project.getTitle(),
                    project.getTaggedAs(),
                    project.getClientName(),
                    project.getStatus(),
                    project.getStartDate(),
                    project.getEndDate(),
                    project.getDescription(),
                    project.getLiveDemoUrl(),
                    project.getGithubUrl(),
                    project.getCreatedAt());
        }
    }
}
