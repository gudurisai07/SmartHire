package com.recruitment.controller;

import com.recruitment.dto.ProfileDtos.CandidateEducationEntry;
import com.recruitment.dto.ProfileDtos.CandidateProfile;
import com.recruitment.entity.Candidate;
import com.recruitment.entity.User;
import com.recruitment.repository.CandidateRepository;
import com.recruitment.repository.UserRepository;
import com.recruitment.service.FileStorageService;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class CandidateControllerProfileTest {
    private final UserRepository users = mock(UserRepository.class);
    private final CandidateRepository candidates = mock(CandidateRepository.class);
    private final CandidateController controller = new CandidateController(
            users, candidates, mock(FileStorageService.class));

    @Test
    void savesEducationHistoryAndKeepsLegacyHighestQualificationFieldsInSync() {
        User user = new User();
        user.setEmail("candidate@example.com");
        user.setName("Candidate");
        Candidate candidate = new Candidate();
        candidate.setUser(user);
        when(users.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(candidates.findByUser(user)).thenReturn(Optional.of(candidate));
        when(candidates.save(candidate)).thenReturn(candidate);

        CandidateProfile request = new CandidateProfile(
                "Candidate", user.getEmail(), null, null, null, null, null, null, null,
                null, null, null, null, null, null,
                List.of(
                        new CandidateEducationEntry("TENTH", "SSC", "North School", 2014),
                        new CandidateEducationEntry("INTERMEDIATE", "MPC", "Central College", 2016),
                        new CandidateEducationEntry("UNDERGRADUATE", "B.Tech", "State University", 2020),
                        new CandidateEducationEntry("POSTGRADUATE", "MCA", "City University", 2022)));

        CandidateProfile saved = controller.updateProfile(request,
                new UsernamePasswordAuthenticationToken(user.getEmail(), "password"));

        assertEquals(4, saved.educationHistory().size());
        assertEquals("MCA", saved.education());
        assertEquals(2022, saved.graduationYear());
    }
}
