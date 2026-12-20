package com.recruitment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class ChatDtos {
    private ChatDtos() {}

    public record SendMessageRequest(
            @NotBlank @Size(max = 2000) String message
    ) {}

    public record MessageResponse(
            Long id,
            String userMessage,
            String assistantMessage,
            Instant createdAt
    ) {}
}
