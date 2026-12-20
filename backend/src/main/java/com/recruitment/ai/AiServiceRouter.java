package com.recruitment.ai;

import com.fasterxml.jackson.databind.JsonNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Primary;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.Locale;
import java.util.List;
import java.util.Optional;
import java.util.function.Function;

@Service
@Primary
public class AiServiceRouter implements AiService {
    private static final Logger logger = LoggerFactory.getLogger(AiServiceRouter.class);

    private final AiService primary;
    private final AiService fallback;
    private final String primaryName;
    private final String fallbackName;

    @Autowired
    public AiServiceRouter(Optional<GeminiService> gemini,
                           Optional<OllamaService> ollama,
                           @Value("${app.ai.provider:gemini}") String primaryProvider,
                           @Value("${app.ai.fallback-provider:}") String fallbackProvider) {
        this.primaryName = normalize(primaryProvider);
        this.fallbackName = normalize(fallbackProvider);
        this.primary = provider(this.primaryName, gemini, ollama);
        this.fallback = this.fallbackName.isBlank() || this.fallbackName.equals(this.primaryName)
                ? null : provider(this.fallbackName, gemini, ollama);
    }

    AiServiceRouter(AiService primary, AiService fallback, String primaryName, String fallbackName) {
        this.primary = primary;
        this.fallback = fallback;
        this.primaryName = primaryName;
        this.fallbackName = fallbackName;
    }

    @Override public JsonNode analyzeResume(String resumeText) {
        return route("resume analysis", service -> service.analyzeResume(resumeText));
    }

    @Override public JsonNode matchResumeWithJob(String resumeText, String jobDescription) {
        return route("job matching", service -> service.matchResumeWithJob(resumeText, jobDescription));
    }

    @Override public JsonNode screenApplicantWithJob(String resumeText, String jobDescription) {
        return route("applicant screening", service -> service.screenApplicantWithJob(resumeText, jobDescription));
    }

    @Override public JsonNode generateInterviewQuestions(String resumeText, String jobDescription,
                                                         String category, String difficulty, int count) {
        return route("interview question generation",
                service -> service.generateInterviewQuestions(resumeText, jobDescription, category, difficulty, count));
    }

    @Override public JsonNode improveResume(String resumeText, String jobDescription) {
        return route("resume improvement", service -> service.improveResume(resumeText, jobDescription));
    }

    @Override public JsonNode generateLatexResume(String resumeText, String jobDescription, String templateId) {
        return route("resume generation",
                service -> service.generateLatexResume(resumeText, jobDescription, templateId));
    }

    @Override public JsonNode evaluateInterviewAnswer(String question, String answer, String skills, String jobRole) {
        return route("interview answer evaluation",
                service -> service.evaluateInterviewAnswer(question, answer, skills, jobRole));
    }

    @Override public String chat(String systemPrompt, List<ChatTurn> history, String message) {
        return route("chat response", service -> service.chat(systemPrompt, history, message));
    }

    private <T> T route(String operation, Function<AiService, T> request) {
        try {
            return request.apply(primary);
        } catch (ResponseStatusException primaryFailure) {
            if (fallback == null || !isProviderFailure(primaryFailure)) {
                throw primaryFailure;
            }
            logger.warn("AI provider {} failed for {} with HTTP {}; trying {}.",
                    primaryName, operation, primaryFailure.getStatusCode().value(), fallbackName);
            try {
                return request.apply(fallback);
            } catch (ResponseStatusException fallbackFailure) {
                fallbackFailure.addSuppressed(primaryFailure);
                logger.warn("AI provider fallback {} also failed for {} with HTTP {}.",
                        fallbackName, operation, fallbackFailure.getStatusCode().value());
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                        operation + " failed on " + primaryName + " and fallback " + fallbackName
                                + ". Primary: " + reason(primaryFailure)
                                + " Fallback: " + reason(fallbackFailure),
                        fallbackFailure);
            }
        }
    }

    private boolean isProviderFailure(ResponseStatusException exception) {
        int status = exception.getStatusCode().value();
        return status == 429 || status >= 500;
    }

    private String reason(ResponseStatusException exception) {
        return exception.getReason() == null ? "provider request failed." : exception.getReason();
    }

    private AiService provider(String name, Optional<GeminiService> gemini, Optional<OllamaService> ollama) {
        return switch (name) {
            case "gemini" -> gemini.orElseThrow(() -> new IllegalStateException("Gemini provider is not configured"));
            case "ollama" -> ollama.orElseThrow(() -> new IllegalStateException("Ollama provider is not configured"));
            default -> throw new IllegalArgumentException("AI provider must be 'gemini' or 'ollama'");
        };
    }

    private static String normalize(String value) {
        return value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
    }
}
