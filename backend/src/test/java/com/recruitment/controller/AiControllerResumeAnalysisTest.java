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

    @Test
    void resumeAnalysisFillsMissingProfileDetailsAndStructuredEducation() throws Exception {
        User user = new User();
        user.setEmail("candidate@example.com");
        Candidate candidate = new Candidate();
        candidate.setUser(user);
        candidate.setResumePath("stored-resume.pdf");
        when(users.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(candidates.findByUser(user)).thenReturn(Optional.of(candidate));
        when(fileStorage.read("stored-resume.pdf")).thenReturn(emptyPdf());
        when(ai.analyzeResume(anyString())).thenReturn(new ObjectMapper().readTree("""
                {
                  "phone": "+1 555 123 4567",
                  "location": "Seattle, WA",
                  "professionalSummary": "Backend engineer with Java experience.",
                  "technicalSkills": ["Java", "Spring"],
                  "education": ["B.Tech Computer Science"],
                  "educationHistory": [
                    {"level":"TENTH","qualification":"SSC","institution":"North School","graduationYear":"2014"},
                    {"level":"INTERMEDIATE","qualification":"MPC","institution":"Central College","graduationYear":"2016"},
                    {"level":"UNDERGRADUATE","qualification":"B.Tech Computer Science","institution":"State University","graduationYear":"2020"},
                    {"level":"POSTGRADUATE","qualification":"MCA","institution":"City University","graduationYear":"2022"}
                  ],
                  "workExperience": ["Software Engineer at Example Co (2022-2025)"],
                  "experienceYears": "3",
                  "strengths": [],
                  "weaknesses": [],
                  "recommendedImprovements": []
                }
                """));

        controller.analyze(null, new UsernamePasswordAuthenticationToken(user.getEmail(), "password"));

        assertEquals("+1 555 123 4567", candidate.getPhone());
        assertEquals("Seattle, WA", candidate.getLocation());
        assertEquals("Backend engineer with Java experience.", candidate.getProfessionalSummary());
        assertEquals("Software Engineer at Example Co (2022-2025)", candidate.getExperience());
        assertEquals(3, candidate.getExperienceYears());
        assertEquals("MCA", candidate.getEducation());
        assertEquals(2022, candidate.getGraduationYear());
        assertEquals(4, candidate.getEducationHistory().size());
        assertEquals("State University", candidate.getEducationHistory().get(2).getInstitution());
        verify(candidates).save(candidate);
    }

    @Test
    void resumeAnalysisUsesEducationEntriesWithoutLevelsAndLegacyEducationLists() throws Exception {
        User user = new User();
        user.setEmail("candidate@example.com");
        Candidate candidate = new Candidate();
        candidate.setUser(user);
        candidate.setResumePath("stored-resume.pdf");
        when(users.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(candidates.findByUser(user)).thenReturn(Optional.of(candidate));
        when(fileStorage.read("stored-resume.pdf")).thenReturn(emptyPdf());
        when(ai.analyzeResume(anyString())).thenReturn(new ObjectMapper().readTree("""
                {
                  "education": ["SSC, North School, 2014", "B.Tech Computer Science, State University, 2020"],
                  "educationHistory": [
                    {"qualification":"MCA","institution":"City University","graduationYear":"2022"}
                  ]
                }
                """));

        controller.analyze(null, new UsernamePasswordAuthenticationToken(user.getEmail(), "password"));

        assertEquals(3, candidate.getEducationHistory().size());
        assertEquals("TENTH", candidate.getEducationHistory().get(1).getLevel());
        assertEquals(2014, candidate.getEducationHistory().get(1).getGraduationYear());
        assertEquals("UNDERGRADUATE", candidate.getEducationHistory().get(2).getLevel());
        assertEquals(2020, candidate.getEducationHistory().get(2).getGraduationYear());
        assertEquals("POSTGRADUATE", candidate.getEducationHistory().get(0).getLevel());
        assertEquals("City University", candidate.getEducationHistory().get(0).getInstitution());
    }

    @Test
    void resumeAnalysisDoesNotReplaceExistingProfileDetails() throws Exception {
        User user = new User();
        user.setEmail("candidate@example.com");
        Candidate candidate = new Candidate();
        candidate.setUser(user);
        candidate.setResumePath("stored-resume.pdf");
        candidate.setPhone("+1 555 000 0000");
        candidate.setLocation("Current location");
        candidate.setProfessionalSummary("My existing summary");
        candidate.setExperience("My existing experience");
        candidate.setExperienceYears(2);
        candidate.setEducation("B.Tech");
        candidate.setGraduationYear(2021);
        when(users.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(candidates.findByUser(user)).thenReturn(Optional.of(candidate));
        when(fileStorage.read("stored-resume.pdf")).thenReturn(emptyPdf());
        when(ai.analyzeResume(anyString())).thenReturn(new ObjectMapper().readTree("""
                {
                  "phone": "+1 555 999 9999",
                  "location": "Elsewhere",
                  "professionalSummary": "Generated summary",
                  "technicalSkills": [],
                  "education": [],
                  "educationHistory": [],
                  "workExperience": ["Generated experience"],
                  "experienceYears": "8",
                  "strengths": [],
                  "weaknesses": [],
                  "recommendedImprovements": []
                }
                """));

        controller.analyze(null, new UsernamePasswordAuthenticationToken(user.getEmail(), "password"));

        assertEquals("+1 555 000 0000", candidate.getPhone());
        assertEquals("Current location", candidate.getLocation());
        assertEquals("My existing summary", candidate.getProfessionalSummary());
        assertEquals("My existing experience", candidate.getExperience());
        assertEquals(2, candidate.getExperienceYears());
        assertEquals("B.Tech", candidate.getEducation());
        assertEquals(2021, candidate.getGraduationYear());
    }

    private byte[] emptyPdf() throws Exception {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            document.addPage(new PDPage());
            document.save(output);
            return output.toByteArray();
        }
    }
}
