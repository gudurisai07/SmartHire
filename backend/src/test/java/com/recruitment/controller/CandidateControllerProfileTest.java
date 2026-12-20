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
                        new CandidateEducationEntry("POSTGRADUATE", "MCA", "City University", 2022),
                        new CandidateEducationEntry("DEGREE", "B.Sc in Computer Science", "Degree University", 2023,
                                "B.Sc", "Computer Science", "FULL_TIME", 2020, 2023, "CGPA"),
                        new CandidateEducationEntry("BTECH", "B.Tech in Information Technology", "Tech University", 2024,
                                "B.Tech", "Information Technology", "PART_TIME", 2020, 2024, "PERCENTAGE"),
                        new CandidateEducationEntry("MCA", "MCA", "MCA University", 2025,
                                "MCA", "Computer Applications", "DISTANCE", 2023, 2025, "CGPA"),
                        new CandidateEducationEntry("MBA", "MBA", "Business University", 2026,
                                "MBA", "Finance", "FULL_TIME", 2024, 2026, "GPA")));

        CandidateProfile saved = controller.updateProfile(request,
                new UsernamePasswordAuthenticationToken(user.getEmail(), "password"));

        assertEquals(8, saved.educationHistory().size());
        assertEquals("MBA", saved.education());
        assertEquals(2026, saved.graduationYear());
        var degree = saved.educationHistory().stream().filter(entry -> entry.level().equals("DEGREE")).findFirst().orElseThrow();
        assertEquals("B.Sc", degree.course());
        assertEquals("Computer Science", degree.specialization());
        assertEquals("FULL_TIME", degree.courseType());
        assertEquals(2020, degree.startYear());
        assertEquals(2023, degree.endYear());
        assertEquals("CGPA", degree.gradingSystem());
    }
}
