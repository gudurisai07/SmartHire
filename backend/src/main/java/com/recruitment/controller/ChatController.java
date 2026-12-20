package com.recruitment.controller;

import com.recruitment.ai.ChatTurn;
import com.recruitment.ai.GeminiService;
import com.recruitment.dto.ChatDtos.MessageResponse;
import com.recruitment.dto.ChatDtos.SendMessageRequest;
import com.recruitment.entity.CandidateChatMessage;
import com.recruitment.entity.RecruiterChatMessage;
import com.recruitment.entity.User;
import com.recruitment.repository.CandidateChatMessageRepository;
import com.recruitment.repository.RecruiterChatMessageRepository;
import com.recruitment.repository.UserRepository;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Comparator;
import java.util.List;

@RestController
@RequestMapping("/api/chat")
public class ChatController {
    private static final String CANDIDATE_PROMPT = """
            You are SmartHire Career Assistant, a helpful career coach for job seekers.
            Help with resumes, job-search strategy, applications, interview preparation, and workplace skills.
            Be practical, respectful, and concise. Never claim to submit applications, access private account data,
            guarantee employment, or make up job listings or user qualifications. Do not ask for passwords,
            payment details, or sensitive personal information. Clearly say when advice needs verification.
            """;
    private static final String RECRUITER_PROMPT = """
            You are SmartHire Hiring Assistant, a helpful assistant for recruiters.
            Help with job descriptions, structured interviews, inclusive hiring process, and recruitment operations.
            Be practical, respectful, and concise. Base suggestions on job-related criteria only; never recommend
            decisions based on protected or personal characteristics. Never claim to contact candidates, change
            applications, or access private account data. Do not ask for passwords or sensitive personal information.
            Clearly say when advice needs verification.
            """;
    private static final int MAX_HISTORY = 8;

    private final GeminiService gemini;
    private final UserRepository users;
    private final CandidateChatMessageRepository candidateMessages;
    private final RecruiterChatMessageRepository recruiterMessages;

    public ChatController(
            GeminiService gemini,
            UserRepository users,
            CandidateChatMessageRepository candidateMessages,
            RecruiterChatMessageRepository recruiterMessages) {
        this.gemini = gemini;
        this.users = users;
        this.candidateMessages = candidateMessages;
        this.recruiterMessages = recruiterMessages;
    }

    @GetMapping("/candidate/messages")
    @PreAuthorize("hasRole('CANDIDATE')")
    public List<MessageResponse> candidateHistory(Authentication authentication) {
        User user = currentUser(authentication);
        return candidateMessages.findTop30ByUserOrderByCreatedAtDesc(user).stream()
                .sorted(Comparator.comparing(CandidateChatMessage::getCreatedAt))
                .map(message -> new MessageResponse(message.getId(), message.getUserMessage(),
                        message.getAssistantMessage(), message.getCreatedAt()))
                .toList();
    }

    @PostMapping("/candidate/messages")
    @PreAuthorize("hasRole('CANDIDATE')")
    public MessageResponse candidateMessage(
            @Valid @RequestBody SendMessageRequest request,
            Authentication authentication) {
        User user = currentUser(authentication);
        String message = request.message().trim();
        List<CandidateChatMessage> recent = candidateMessages.findTop30ByUserOrderByCreatedAtDesc(user).stream()
                .sorted(Comparator.comparing(CandidateChatMessage::getCreatedAt))
                .toList();
        List<ChatTurn> history = recent.stream()
                .skip(Math.max(0, recent.size() - MAX_HISTORY))
                .flatMap(exchange -> List.of(
                        new ChatTurn("user", exchange.getUserMessage()),
                        new ChatTurn("assistant", exchange.getAssistantMessage())).stream())
                .toList();
        String reply = gemini.chat(CANDIDATE_PROMPT, history, message);
        CandidateChatMessage exchange = new CandidateChatMessage();
        exchange.setUser(user);
        exchange.setUserMessage(message);
        exchange.setAssistantMessage(reply);
        exchange = candidateMessages.save(exchange);
        return new MessageResponse(exchange.getId(), exchange.getUserMessage(),
                exchange.getAssistantMessage(), exchange.getCreatedAt());
    }

    @GetMapping("/recruiter/messages")
    @PreAuthorize("hasRole('RECRUITER')")
    public List<MessageResponse> recruiterHistory(Authentication authentication) {
        User user = currentUser(authentication);
        return recruiterMessages.findTop30ByUserOrderByCreatedAtDesc(user).stream()
                .sorted(Comparator.comparing(RecruiterChatMessage::getCreatedAt))
                .map(message -> new MessageResponse(message.getId(), message.getUserMessage(),
                        message.getAssistantMessage(), message.getCreatedAt()))
                .toList();
    }

    @PostMapping("/recruiter/messages")
    @PreAuthorize("hasRole('RECRUITER')")
    public MessageResponse recruiterMessage(
            @Valid @RequestBody SendMessageRequest request,
            Authentication authentication) {
        User user = currentUser(authentication);
        List<RecruiterChatMessage> recent = recruiterMessages.findTop30ByUserOrderByCreatedAtDesc(user).stream()
                .sorted(Comparator.comparing(RecruiterChatMessage::getCreatedAt))
                .toList();
        List<ChatTurn> history = recent.stream()
                .skip(Math.max(0, recent.size() - MAX_HISTORY))
                .flatMap(exchange -> List.of(
                        new ChatTurn("user", exchange.getUserMessage()),
                        new ChatTurn("assistant", exchange.getAssistantMessage())).stream())
                .toList();
        String message = request.message().trim();
        String reply = gemini.chat(RECRUITER_PROMPT, history, message);
        RecruiterChatMessage exchange = new RecruiterChatMessage();
        exchange.setUser(user);
        exchange.setUserMessage(message);
        exchange.setAssistantMessage(reply);
        exchange = recruiterMessages.save(exchange);
        return new MessageResponse(exchange.getId(), exchange.getUserMessage(),
                exchange.getAssistantMessage(), exchange.getCreatedAt());
    }

    private User currentUser(Authentication authentication) {
        return users.findByEmail(authentication.getName()).orElseThrow();
    }
}
