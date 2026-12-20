package com.recruitment.controller;

import com.recruitment.ai.GeminiService;
import com.recruitment.entity.CandidateChatMessage;
import com.recruitment.entity.RecruiterChatMessage;
import com.recruitment.entity.User;
import com.recruitment.repository.CandidateChatMessageRepository;
import com.recruitment.repository.RecruiterChatMessageRepository;
import com.recruitment.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.Authentication;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ChatControllerTest {
    private final GeminiService gemini = mock(GeminiService.class);
    private final UserRepository users = mock(UserRepository.class);
    private final CandidateChatMessageRepository candidateMessages = mock(CandidateChatMessageRepository.class);
    private final RecruiterChatMessageRepository recruiterMessages = mock(RecruiterChatMessageRepository.class);
    private final ChatController controller = new ChatController(gemini, users, candidateMessages, recruiterMessages);
    private final Authentication authentication = mock(Authentication.class);

    @Test
    void candidateChatUsesAndStoresOnlyCandidateHistory() {
        User user = new User();
        when(authentication.getName()).thenReturn("candidate@example.com");
        when(users.findByEmail("candidate@example.com")).thenReturn(Optional.of(user));
        when(candidateMessages.findTop30ByUserOrderByCreatedAtDesc(user)).thenReturn(List.of());
        when(gemini.chat(anyString(), anyList(), eq("How do I prepare?"))).thenReturn("Practice with role-specific examples.");
        when(candidateMessages.save(any(CandidateChatMessage.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var result = controller.candidateMessage(
                new com.recruitment.dto.ChatDtos.SendMessageRequest("  How do I prepare?  "), authentication);

        assertEquals("How do I prepare?", result.userMessage());
        assertEquals("Practice with role-specific examples.", result.assistantMessage());
        verify(candidateMessages).save(any(CandidateChatMessage.class));
        verify(recruiterMessages, never()).save(any(RecruiterChatMessage.class));
    }

    @Test
    void recruiterChatUsesAndStoresOnlyRecruiterHistory() {
        User user = new User();
        when(authentication.getName()).thenReturn("recruiter@example.com");
        when(users.findByEmail("recruiter@example.com")).thenReturn(Optional.of(user));
        when(recruiterMessages.findTop30ByUserOrderByCreatedAtDesc(user)).thenReturn(List.of());
        when(gemini.chat(anyString(), anyList(), eq("Write an inclusive job ad."))).thenReturn("Focus on role requirements.");
        when(recruiterMessages.save(any(RecruiterChatMessage.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var result = controller.recruiterMessage(
                new com.recruitment.dto.ChatDtos.SendMessageRequest("Write an inclusive job ad."), authentication);

        assertEquals("Write an inclusive job ad.", result.userMessage());
        assertEquals("Focus on role requirements.", result.assistantMessage());
        verify(recruiterMessages).save(any(RecruiterChatMessage.class));
        verify(candidateMessages, never()).save(any(CandidateChatMessage.class));
    }
}
