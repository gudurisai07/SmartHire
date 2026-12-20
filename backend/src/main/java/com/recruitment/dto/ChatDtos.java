package com.recruitment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public final class ChatDtos {
    private ChatDtos() {}

    public record SendMessageRequest(
            @NotBlank @Size(max = 2000) String message
    ) {}

    public record RecruiterJobDraftRequest(
            @NotBlank @Size(max = 12000) String conversation
    ) {}

    public record RecruiterJobDraftResponse(
            String title,
            String description,
            String requiredSkills,
            String qualification,
            String experience,
            String location,
            String employmentType,
            String salaryRange,
            String applicationDeadline,
            String clarificationQuestion,
            boolean readyToPost
    ) {}

    public record MessageResponse(
            Long id,
            String userMessage,
            String assistantMessage,
            Instant createdAt,
            List<String> attachments
    ) {}
}
