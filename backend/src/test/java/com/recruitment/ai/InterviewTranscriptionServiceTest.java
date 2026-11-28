package com.recruitment.ai;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

class InterviewTranscriptionServiceTest {
    private final LocalTranscriptionService local = mock(LocalTranscriptionService.class);
    private final GeminiService gemini = mock(GeminiService.class);

    @Test
    void fallsBackToGeminiWhenLocalAudioTranscriptionFails() {
        byte[] audio = {1, 2, 3};
        when(local.transcribe(audio, "audio/webm"))
                .thenThrow(new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Local transcription failed."));
        when(gemini.transcribeAudio(audio, "audio/webm")).thenReturn("I built a Java service.");
        InterviewTranscriptionService service = new InterviewTranscriptionService(local, Optional.of(gemini));

        assertEquals("I built a Java service.", service.transcribe(audio, "audio/webm"));
        verify(gemini).transcribeAudio(audio, "audio/webm");
    }

    @Test
    void doesNotSendVideoRecordingsToAudioTranscriptionFallback() {
        byte[] video = {1, 2, 3};
        ResponseStatusException localFailure =
                new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Local transcription failed.");
        when(local.transcribe(video, "video/webm")).thenThrow(localFailure);
        InterviewTranscriptionService service = new InterviewTranscriptionService(local, Optional.of(gemini));

        assertEquals(localFailure, assertThrows(ResponseStatusException.class,
                () -> service.transcribe(video, "video/webm")));
        verifyNoInteractions(gemini);
    }
}
