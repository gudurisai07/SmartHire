package com.recruitment.ai;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

@Service
public class InterviewTranscriptionService {
    private static final Logger logger = LoggerFactory.getLogger(InterviewTranscriptionService.class);

    private final LocalTranscriptionService localTranscription;
    private final Optional<GeminiService> gemini;

    public InterviewTranscriptionService(LocalTranscriptionService localTranscription,
                                         Optional<GeminiService> gemini) {
        this.localTranscription = localTranscription;
        this.gemini = gemini;
    }

    public String transcribe(byte[] recording, String mimeType) {
        try {
            return localTranscription.transcribe(recording, mimeType);
        } catch (ResponseStatusException localFailure) {
            if (!mimeType.startsWith("audio/") || gemini.isEmpty()) {
                throw localFailure;
            }

            try {
                logger.warn("Local speech transcription failed with HTTP {}; trying Gemini fallback.",
                        localFailure.getStatusCode().value());
                return gemini.get().transcribeAudio(recording, mimeType);
            } catch (ResponseStatusException fallbackFailure) {
                fallbackFailure.addSuppressed(localFailure);
                logger.warn("Gemini speech transcription fallback failed with HTTP {}.",
                        fallbackFailure.getStatusCode().value());
                String reason = fallbackFailure.getReason();
                throw new ResponseStatusException(fallbackFailure.getStatusCode(),
                        "Local transcription failed and Gemini fallback was unavailable"
                                + (reason == null ? "." : ": " + reason),
                        fallbackFailure);
            }
        }
    }
}
