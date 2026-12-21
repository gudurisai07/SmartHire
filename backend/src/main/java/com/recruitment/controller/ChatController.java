package com.recruitment.controller;

import com.recruitment.ai.ChatTurn;
import com.recruitment.ai.GeminiService;
import com.recruitment.ai.GeminiService.ChatAttachment;
import com.recruitment.dto.ChatDtos.RecruiterJobDraftRequest;
import com.recruitment.dto.ChatDtos.RecruiterJobDraftResponse;
import com.recruitment.dto.ChatDtos.MessageResponse;
import com.recruitment.dto.ChatDtos.SendMessageRequest;
import com.recruitment.entity.CandidateChatMessage;
import com.recruitment.entity.RecruiterChatMessage;
import com.recruitment.entity.User;
import com.recruitment.repository.CandidateChatMessageRepository;
import com.recruitment.repository.RecruiterChatMessageRepository;
import com.recruitment.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Comparator;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@RestController
@RequestMapping("/api/chat")
public class ChatController {
    private static final int MAX_HISTORY = 8;
    private static final int MAX_ATTACHMENTS = 3;
    private static final int MAX_TEXT_LENGTH = 2000;
    private static final int MAX_TEXT_FILE_CHARACTERS = 20_000;
    private static final long MAX_IMAGE_BYTES = 5 * 1024 * 1024;
    private static final long MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
    private static final long MAX_TOTAL_ATTACHMENT_BYTES = 15 * 1024 * 1024;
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
                        message.getAssistantMessage(), message.getCreatedAt(), attachmentList(message.getAttachmentNames())))
                .toList();
    }

    @PostMapping("/candidate/messages")
    @PreAuthorize("hasRole('CANDIDATE')")
    public MessageResponse candidateMessage(
            @Valid @RequestBody SendMessageRequest request,
            Authentication authentication) {
        return sendCandidateMessage(request.message(), List.of(), authentication);
    }

    @PostMapping(value = "/candidate/messages/attachments", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('CANDIDATE')")
    public MessageResponse candidateMessageWithAttachments(
            @RequestPart(value = "message", required = false) String message,
            @RequestPart(value = "files", required = false) List<MultipartFile> files,
            Authentication authentication) throws IOException {
        return sendCandidateMessage(message, files, authentication);
    }

    @DeleteMapping("/candidate/messages")
    @PreAuthorize("hasRole('CANDIDATE')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void clearCandidateHistory(Authentication authentication) {
        candidateMessages.deleteByUser(currentUser(authentication));
    }

    private MessageResponse sendCandidateMessage(String rawMessage, List<MultipartFile> files,
                                                 Authentication authentication) {
        List<ChatAttachment> attachments = prepareAttachments(files);
        String message = normalizedMessage(rawMessage, attachments);
        User user = currentUser(authentication);
        List<CandidateChatMessage> recent = candidateMessages.findTop30ByUserOrderByCreatedAtDesc(user).stream()
                .sorted(Comparator.comparing(CandidateChatMessage::getCreatedAt))
                .toList();
        List<ChatTurn> history = recent.stream()
                .skip(Math.max(0, recent.size() - MAX_HISTORY))
                .flatMap(exchange -> List.of(
                        new ChatTurn("user", withAttachmentNames(exchange.getUserMessage(), exchange.getAttachmentNames())),
                        new ChatTurn("assistant", exchange.getAssistantMessage())).stream())
                .toList();
        String reply = attachments.isEmpty()
                ? gemini.chat(CANDIDATE_PROMPT, history, message)
                : gemini.chat(CANDIDATE_PROMPT, history, message, attachments);
        CandidateChatMessage exchange = new CandidateChatMessage();
        exchange.setUser(user);
        exchange.setUserMessage(message);
        exchange.setAssistantMessage(reply);
        exchange.setAttachmentNames(attachmentNames(attachments));
        exchange = candidateMessages.save(exchange);
        return new MessageResponse(exchange.getId(), exchange.getUserMessage(),
                exchange.getAssistantMessage(), exchange.getCreatedAt(), attachmentList(exchange.getAttachmentNames()));
    }

    @GetMapping("/recruiter/messages")
    @PreAuthorize("hasRole('RECRUITER')")
    public List<MessageResponse> recruiterHistory(Authentication authentication) {
        User user = currentUser(authentication);
        return recruiterMessages.findTop30ByUserOrderByCreatedAtDesc(user).stream()
                .sorted(Comparator.comparing(RecruiterChatMessage::getCreatedAt))
                .map(message -> new MessageResponse(message.getId(), message.getUserMessage(),
                        message.getAssistantMessage(), message.getCreatedAt(), attachmentList(message.getAttachmentNames())))
                .toList();
    }

    @PostMapping("/recruiter/messages")
    @PreAuthorize("hasRole('RECRUITER')")
    public MessageResponse recruiterMessage(
            @Valid @RequestBody SendMessageRequest request,
            Authentication authentication) {
        return sendRecruiterMessage(request.message(), List.of(), authentication);
    }

    @PostMapping(value = "/recruiter/messages/attachments", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('RECRUITER')")
    public MessageResponse recruiterMessageWithAttachments(
            @RequestPart(value = "message", required = false) String message,
            @RequestPart(value = "files", required = false) List<MultipartFile> files,
            Authentication authentication) throws IOException {
        return sendRecruiterMessage(message, files, authentication);
    }

    @DeleteMapping("/recruiter/messages")
    @PreAuthorize("hasRole('RECRUITER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void clearRecruiterHistory(Authentication authentication) {
        recruiterMessages.deleteByUser(currentUser(authentication));
    }

    @PostMapping("/recruiter/job-draft")
    @PreAuthorize("hasRole('RECRUITER')")
    public RecruiterJobDraftResponse recruiterJobDraft(
            @Valid @RequestBody RecruiterJobDraftRequest request) {
        JsonNode draft = gemini.createRecruiterJobDraft(request.conversation().trim());
        String title = jsonText(draft, "title");
        String description = jsonText(draft, "description");
        String clarificationQuestion = jsonText(draft, "clarificationQuestion");
        boolean readyToPost = !title.isBlank() && !description.isBlank() && clarificationQuestion.isBlank();
        return new RecruiterJobDraftResponse(
                title,
                description,
                jsonText(draft, "requiredSkills"),
                jsonText(draft, "qualification"),
                jsonText(draft, "experience"),
                jsonText(draft, "location"),
                jsonText(draft, "employmentType"),
                jsonText(draft, "salaryRange"),
                jsonText(draft, "applicationDeadline"),
                clarificationQuestion,
                readyToPost);
    }

    private MessageResponse sendRecruiterMessage(String rawMessage, List<MultipartFile> files,
                                                 Authentication authentication) {
        List<ChatAttachment> attachments = prepareAttachments(files);
        String message = normalizedMessage(rawMessage, attachments);
        User user = currentUser(authentication);
        List<RecruiterChatMessage> recent = recruiterMessages.findTop30ByUserOrderByCreatedAtDesc(user).stream()
                .sorted(Comparator.comparing(RecruiterChatMessage::getCreatedAt))
                .toList();
        List<ChatTurn> history = recent.stream()
                .skip(Math.max(0, recent.size() - MAX_HISTORY))
                .flatMap(exchange -> List.of(
                        new ChatTurn("user", withAttachmentNames(exchange.getUserMessage(), exchange.getAttachmentNames())),
                        new ChatTurn("assistant", exchange.getAssistantMessage())).stream())
                .toList();
        String reply = attachments.isEmpty()
                ? gemini.chat(RECRUITER_PROMPT, history, message)
                : gemini.chat(RECRUITER_PROMPT, history, message, attachments);
        RecruiterChatMessage exchange = new RecruiterChatMessage();
        exchange.setUser(user);
        exchange.setUserMessage(message);
        exchange.setAssistantMessage(reply);
        exchange.setAttachmentNames(attachmentNames(attachments));
        exchange = recruiterMessages.save(exchange);
        return new MessageResponse(exchange.getId(), exchange.getUserMessage(),
                exchange.getAssistantMessage(), exchange.getCreatedAt(), attachmentList(exchange.getAttachmentNames()));
    }

    private List<ChatAttachment> prepareAttachments(List<MultipartFile> files) {
        if (files == null || files.isEmpty()) return List.of();
        if (files.size() > MAX_ATTACHMENTS) {
            throw badRequest("Attach no more than " + MAX_ATTACHMENTS + " files to one message.");
        }
        long totalBytes = files.stream().mapToLong(MultipartFile::getSize).sum();
        if (totalBytes > MAX_TOTAL_ATTACHMENT_BYTES) {
            throw badRequest("The combined attachment size must be 15 MB or less.");
        }

        List<ChatAttachment> attachments = new ArrayList<>();
        for (MultipartFile file : files) {
            if (file.isEmpty()) throw badRequest("Remove empty files before sending.");
            String fileName = safeFileName(file.getOriginalFilename());
            String extension = extension(fileName);
            byte[] data;
            try {
                data = file.getBytes();
            } catch (IOException exception) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Could not read the attached file: " + fileName, exception);
            }

            String mimeType = switch (extension) {
                case ".jpg", ".jpeg" -> "image/jpeg";
                case ".png" -> "image/png";
                case ".webp" -> "image/webp";
                case ".pdf" -> "application/pdf";
                case ".docx" -> "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
                case ".txt" -> "text/plain";
                default -> throw badRequest("Unsupported attachment type. Use JPG, PNG, WebP, PDF, DOCX, or TXT.");
            };
            boolean image = mimeType.startsWith("image/");
            long fileLimit = image ? MAX_IMAGE_BYTES : MAX_DOCUMENT_BYTES;
            if (data.length > fileLimit) {
                throw badRequest(image ? "Images must be 5 MB or smaller." : "Documents must be 10 MB or smaller.");
            }
            String declaredType = file.getContentType();
            if (declaredType != null && !declaredType.isBlank() && !"application/octet-stream".equals(declaredType)
                    && !mimeType.equalsIgnoreCase(declaredType)) {
                throw badRequest("The file type does not match its filename: " + fileName);
            }
            if (!validSignature(extension, data)) {
                throw badRequest("The attached file is not a valid " + extension.substring(1).toUpperCase(Locale.ROOT) + " file.");
            }
            String textContent = extension.equals(".txt") ? textFileContent(fileName, data) : null;
            attachments.add(new ChatAttachment(fileName, mimeType, data, textContent));
        }
        return attachments;
    }

    private String normalizedMessage(String rawMessage, List<ChatAttachment> attachments) {
        String message = rawMessage == null ? "" : rawMessage.trim();
        if (message.length() > MAX_TEXT_LENGTH) throw badRequest("Messages must be 2000 characters or fewer.");
        if (message.isBlank() && attachments.isEmpty()) throw badRequest("Write a message or attach a file first.");
        return message.isBlank() ? "Please analyze the attached file(s) and summarize the key information." : message;
    }

    private boolean validSignature(String extension, byte[] data) {
        return switch (extension) {
            case ".jpg", ".jpeg" -> data.length >= 3 && (data[0] & 0xff) == 0xff
                    && (data[1] & 0xff) == 0xd8 && (data[2] & 0xff) == 0xff;
            case ".png" -> data.length >= 8 && (data[0] & 0xff) == 0x89 && data[1] == 0x50
                    && data[2] == 0x4e && data[3] == 0x47 && data[4] == 0x0d
                    && data[5] == 0x0a && data[6] == 0x1a && data[7] == 0x0a;
            case ".webp" -> data.length >= 12 && asciiAt(data, 0, "RIFF") && asciiAt(data, 8, "WEBP");
            case ".pdf" -> data.length >= 5 && asciiAt(data, 0, "%PDF-");
            case ".docx" -> data.length >= 4 && data[0] == 'P' && data[1] == 'K'
                    && data[2] == 3 && data[3] == 4;
            case ".txt" -> true;
            default -> false;
        };
    }

    private boolean asciiAt(byte[] data, int offset, String expected) {
        if (data.length < offset + expected.length()) return false;
        for (int index = 0; index < expected.length(); index++) {
            if (data[offset + index] != (byte) expected.charAt(index)) return false;
        }
        return true;
    }

    private String textFileContent(String fileName, byte[] data) {
        String text = new String(data, StandardCharsets.UTF_8).replace("\u0000", "").trim();
        if (text.isBlank()) throw badRequest("The text file is empty: " + fileName);
        return text.length() > MAX_TEXT_FILE_CHARACTERS
                ? text.substring(0, MAX_TEXT_FILE_CHARACTERS) : text;
    }

    private String safeFileName(String originalName) {
        String name = originalName == null ? "attachment" : originalName.replace('\\', '/');
        int separator = name.lastIndexOf('/');
        if (separator >= 0) name = name.substring(separator + 1);
        name = name.replaceAll("[\\p{Cntrl}]", "_").trim();
        if (name.isBlank()) name = "attachment";
        return name.length() > 120 ? name.substring(name.length() - 120) : name;
    }

    private String extension(String fileName) {
        int dot = fileName.lastIndexOf('.');
        return dot < 0 ? "" : fileName.substring(dot).toLowerCase(Locale.ROOT);
    }

    private String attachmentNames(List<ChatAttachment> attachments) {
        return attachments.stream().map(ChatAttachment::fileName).reduce((first, second) -> first + "\n" + second).orElse("");
    }

    private List<String> attachmentList(String names) {
        return names == null || names.isBlank() ? List.of() : names.lines().filter(line -> !line.isBlank()).toList();
    }

    private String withAttachmentNames(String message, String names) {
        return names == null || names.isBlank() ? message : message + "\nAttached files: " + names.replace('\n', ',');
    }

    private String jsonText(JsonNode json, String field) {
        return json.path(field).asText("").trim();
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private User currentUser(Authentication authentication) {
        return users.findByEmail(authentication.getName()).orElseThrow();
    }
}
