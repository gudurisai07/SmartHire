package com.recruitment.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AiServiceRouterTest {
    private final ObjectMapper mapper = new ObjectMapper();

    @Test
    void retriesProviderFailureThroughConfiguredFallback() throws Exception {
        AiService primary = mock(AiService.class);
        AiService fallback = mock(AiService.class);
        JsonNode expected = mapper.readTree("{\"questions\":[]}");
        when(primary.matchResumeWithJob("resume", "job")).thenThrow(
                new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Gemini unavailable"));
        when(fallback.matchResumeWithJob("resume", "job")).thenReturn(expected);
        AiServiceRouter router = new AiServiceRouter(primary, fallback, "gemini", "ollama");

        JsonNode result = router.matchResumeWithJob("resume", "job");

        assertEquals(expected, result);
        verify(primary).matchResumeWithJob("resume", "job");
        verify(fallback).matchResumeWithJob("resume", "job");
    }

    @Test
    void preservesPrimaryFailureWhenNoFallbackIsConfigured() {
        AiService primary = mock(AiService.class);
        ResponseStatusException failure =
                new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Gemini unavailable");
        when(primary.analyzeResume("resume")).thenThrow(failure);
        AiServiceRouter router = new AiServiceRouter(primary, null, "gemini", "");

        ResponseStatusException thrown = assertThrows(ResponseStatusException.class,
                () -> router.analyzeResume("resume"));

        assertEquals(failure, thrown);
    }

    @Test
    void retriesChatProviderFailureThroughConfiguredFallback() {
        AiService primary = mock(AiService.class);
        AiService fallback = mock(AiService.class);
        when(primary.chat("career assistant", List.of(), "help"))
                .thenThrow(new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Gemini unavailable"));
        when(fallback.chat("career assistant", List.of(), "help")).thenReturn("Let's review your next step.");
        AiServiceRouter router = new AiServiceRouter(primary, fallback, "gemini", "ollama");

        assertEquals("Let's review your next step.", router.chat("career assistant", List.of(), "help"));
        verify(primary).chat("career assistant", List.of(), "help");
        verify(fallback).chat("career assistant", List.of(), "help");
    }
}
