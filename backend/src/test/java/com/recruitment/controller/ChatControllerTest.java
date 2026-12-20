package com.recruitment.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.recruitment.ai.GeminiService;
import com.recruitment.dto.ChatDtos.RecruiterJobDraftRequest;
import com.recruitment.entity.CandidateChatMessage;
import com.recruitment.entity.RecruiterChatMessage;
import com.recruitment.entity.User;
import com.recruitment.repository.CandidateChatMessageRepository;
import com.recruitment.repository.RecruiterChatMessageRepository;
import com.recruitment.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.Authentication;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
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
    void candidateChatAnalyzesAndRemembersAttachmentNames() throws Exception {
        User user = new User();
        when(authentication.getName()).thenReturn("candidate@example.com");
        when(users.findByEmail("candidate@example.com")).thenReturn(Optional.of(user));
        when(candidateMessages.findTop30ByUserOrderByCreatedAtDesc(user)).thenReturn(List.of());
        when(gemini.chat(anyString(), anyList(), eq("Summarize this file."), anyList()))
                .thenReturn("The notes outline the project scope.");
        when(candidateMessages.save(any(CandidateChatMessage.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        MockMultipartFile file = new MockMultipartFile(
                "files", "notes.txt", "text/plain", "Project scope".getBytes(StandardCharsets.UTF_8));

        var result = controller.candidateMessageWithAttachments("Summarize this file.", List.of(file), authentication);

        assertEquals("The notes outline the project scope.", result.assistantMessage());
        assertEquals(List.of("notes.txt"), result.attachments());
        verify(candidateMessages).save(any(CandidateChatMessage.class));
    }

    @Test
    void candidateChatRejectsUnsupportedAttachmentTypes() {
        MockMultipartFile file = new MockMultipartFile("files", "script.exe",
                "application/octet-stream", new byte[]{1, 2, 3});

        assertThrows(ResponseStatusException.class,
                () -> controller.candidateMessageWithAttachments("", List.of(file), authentication));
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

    @Test
    void recruiterCanTurnConversationIntoAReadyJobDraft() throws Exception {
        when(gemini.createRecruiterJobDraft("Backend Engineer in Hyderabad, Java and Spring Boot, 3+ years."))
                .thenReturn(new ObjectMapper().readTree("""
                        {
                          "title": "Backend Engineer",
                          "description": "Build and maintain backend services.",
                          "requiredSkills": "Java, Spring Boot",
                          "qualification": "",
                          "experience": "3+ years",
                          "location": "Hyderabad",
                          "employmentType": "Full time",
                          "salaryRange": "",
                          "applicationDeadline": "",
                          "clarificationQuestion": ""
                        }
                        """));

        var result = controller.recruiterJobDraft(new RecruiterJobDraftRequest(
                "  Backend Engineer in Hyderabad, Java and Spring Boot, 3+ years.  "));

        assertEquals("Backend Engineer", result.title());
        assertEquals("Hyderabad", result.location());
        assertEquals(true, result.readyToPost());
    }

    @Test
    void recruiterJobDraftRequiresAUsableTitleAndDescription() throws Exception {
        when(gemini.createRecruiterJobDraft("Post a job."))
                .thenReturn(new ObjectMapper().readTree("""
                        {
                          "title": "",
                          "description": "",
                          "requiredSkills": "",
                          "qualification": "",
                          "experience": "",
                          "location": "",
                          "employmentType": "",
                          "salaryRange": "",
                          "applicationDeadline": "",
                          "clarificationQuestion": "Which role should I create?"
                        }
                        """));

        var result = controller.recruiterJobDraft(new RecruiterJobDraftRequest("Post a job."));

        assertEquals(false, result.readyToPost());
        assertEquals("Which role should I create?", result.clarificationQuestion());
    }
}
