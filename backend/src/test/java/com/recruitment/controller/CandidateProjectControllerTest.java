package com.recruitment.controller;

import com.recruitment.dto.CandidateProjectDtos.ProjectRequest;
import com.recruitment.entity.Candidate;
import com.recruitment.entity.CandidateProject;
import com.recruitment.entity.User;
import com.recruitment.repository.CandidateProjectRepository;
import com.recruitment.repository.CandidateRepository;
import com.recruitment.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.Authentication;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class CandidateProjectControllerTest {
    private final CandidateProjectRepository projects = mock(CandidateProjectRepository.class);
    private final CandidateRepository candidates = mock(CandidateRepository.class);
    private final UserRepository users = mock(UserRepository.class);
    private final CandidateProjectController controller =
            new CandidateProjectController(projects, candidates, users);
    private final Authentication authentication = mock(Authentication.class);

    @Test
    void createsProjectWithDemoAndGithubLinksForSignedInCandidate() {
        User user = new User();
        user.setEmail("candidate@example.com");
        Candidate candidate = new Candidate();
        candidate.setId(7L);
        candidate.setUser(user);
        when(authentication.getName()).thenReturn(user.getEmail());
        when(users.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(candidates.findByUser(user)).thenReturn(Optional.of(candidate));
        when(projects.save(any(CandidateProject.class))).thenAnswer(invocation -> invocation.getArgument(0));
        ProjectRequest request = new ProjectRequest(
                "Hiring platform", "EDUCATION", "Personal", "FINISHED",
                "2024-01", "2024-06", "Built a recruitment platform.",
                "https://demo.example.com", "https://github.com/candidate/project");

        var saved = controller.create(request, authentication);

        assertEquals("Hiring platform", saved.title());
        assertEquals("https://demo.example.com", saved.liveDemoUrl());
        assertEquals("https://github.com/candidate/project", saved.githubUrl());
        verify(projects).save(any(CandidateProject.class));
    }

    @Test
    void rejectsUnsafeProjectLinks() {
        ProjectRequest request = new ProjectRequest(
                "Hiring platform", "WORK", "Personal", "IN_PROGRESS",
                "2024-01", "", "Built a recruitment platform.",
                "javascript:alert(1)", "");

        assertThrows(ResponseStatusException.class, () -> controller.create(request, authentication));
    }
}
