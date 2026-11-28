package com.recruitment.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.recruitment.ai.AiService;
import com.recruitment.entity.Candidate;
import com.recruitment.entity.Job;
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
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AiControllerMatchTest {
    private final AiService ai = mock(AiService.class);
    private final CandidateRepository candidates = mock(CandidateRepository.class);
    private final UserRepository users = mock(UserRepository.class);
    private final JobRepository jobs = mock(JobRepository.class);
    private final JobMatchRepository matches = mock(JobMatchRepository.class);
    private final FileStorageService fileStorage = mock(FileStorageService.class);
    private final AiController controller = new AiController(ai, candidates, users, jobs,
            mock(ResumeAnalysisRepository.class), matches,
            mock(InterviewQuestionRepository.class), mock(ResumeImprovementRepository.class), fileStorage);

    @Test
    void matchUsesStructuredJobRequirementsAndValidatesPercentage() throws Exception {
        String email = "candidate@example.com";
        User user = mock(User.class);
        Candidate candidate = mock(Candidate.class);
        Job job = new Job();
        job.setTitle("Backend Engineer");
        job.setRequiredSkills("Java, PostgreSQL");
        job.setQualification("Bachelor's degree");
        job.setExperience("3 years");
        job.setDescription("Build reliable APIs.");
        when(users.findByEmail(email)).thenReturn(Optional.of(user));
        when(candidates.findByUser(user)).thenReturn(Optional.of(candidate));
        when(candidate.getResumePath()).thenReturn("resume.pdf");
        when(jobs.findById(7L)).thenReturn(Optional.of(job));
        when(fileStorage.read("resume.pdf")).thenReturn(emptyPdf());
        when(ai.matchResumeWithJob(anyString(), anyString())).thenReturn(
                new ObjectMapper().readTree("{\"overallMatchPercentage\":78,\"matchingSkills\":[],\"missingSkills\":[]}"));
        var authentication = new UsernamePasswordAuthenticationToken(email, "password");

        var result = controller.match(7L, authentication);

        assertEquals(78, result.path("overallMatchPercentage").asInt());
        verify(ai).matchResumeWithJob(eq(""), org.mockito.ArgumentMatchers.argThat(context ->
                context.contains("Title: Backend Engineer")
                        && context.contains("Required skills: Java, PostgreSQL")
                        && context.contains("Qualifications: Bachelor's degree")
                        && context.contains("Experience: 3 years")
                        && context.contains("Description: Build reliable APIs.")));
    }

    private byte[] emptyPdf() throws Exception {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            document.addPage(new PDPage());
            document.save(output);
            return output.toByteArray();
        }
    }
}
