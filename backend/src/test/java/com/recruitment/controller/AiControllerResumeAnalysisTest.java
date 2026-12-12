package com.recruitment.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.recruitment.ai.AiService;
import com.recruitment.entity.Candidate;
import com.recruitment.entity.User;
import com.recruitment.repository.CandidateRepository;
import com.recruitment.repository.InterviewQuestionRepository;
import com.recruitment.repository.JobMatchRepository;
import com.recruitment.repository.JobRepository;
import com.recruitment.repository.ResumeAnalysisRepository;
import com.recruitment.repository.ResumeImprovementRepository;
import com.recruitment.repository.UserRepository;
import com.recruitment.service.FileStorageService;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;

import java.io.ByteArrayOutputStream;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AiControllerResumeAnalysisTest {
    private final AiService ai = mock(AiService.class);
    private final CandidateRepository candidates = mock(CandidateRepository.class);
    private final UserRepository users = mock(UserRepository.class);
    private final ResumeAnalysisRepository analyses = mock(ResumeAnalysisRepository.class);
    private final FileStorageService fileStorage = mock(FileStorageService.class);
    private final AiController controller = new AiController(ai, candidates, users, mock(JobRepository.class),
            analyses, mock(JobMatchRepository.class), mock(InterviewQuestionRepository.class),
            mock(ResumeImprovementRepository.class), fileStorage);

    @Test
    void resumeAnalysisAddsNewSkillsWithoutMixingStrengthsOrSuggestionsIntoProfileSkills() throws Exception {
        User user = new User();
        user.setEmail("candidate@example.com");
        Candidate candidate = new Candidate();
        candidate.setUser(user);
        candidate.setResumePath("stored-resume.pdf");
        candidate.setSkills("React, JavaScript");
        when(users.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(candidates.findByUser(user)).thenReturn(Optional.of(candidate));
        when(fileStorage.read("stored-resume.pdf")).thenReturn(emptyPdf());
        when(ai.analyzeResume(anyString())).thenReturn(new ObjectMapper().readTree("""
                {
                  "technicalSkills": {
                    "Languages": ["Java", "Kotlin"],
                    "Frameworks": ["Spring"]
                  },
                  "strengths": ["Clear communication"],
                  "recommendedImprovements": ["Add measurable outcomes"]
                }
                """));

        var result = controller.analyze(null, new UsernamePasswordAuthenticationToken(
                user.getEmail(), "password"));

        assertEquals("React, JavaScript, Java, Kotlin, Spring", candidate.getSkills());
        assertEquals(candidate.getSkills(), result.path("profileSkills").asText());
        assertFalse(candidate.getSkills().contains("Clear communication"));
        assertFalse(candidate.getSkills().contains("Add measurable outcomes"));
        verify(candidates).save(candidate);
        verify(analyses).save(any());
    }

    private byte[] emptyPdf() throws Exception {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            document.addPage(new PDPage());
            document.save(output);
            return output.toByteArray();
        }
    }
}
