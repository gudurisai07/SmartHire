package com.recruitment.controller;

import com.recruitment.dto.AuthDtos.RegisterRequest;
import com.recruitment.entity.Recruiter;
import com.recruitment.entity.Role;
import com.recruitment.entity.User;
import com.recruitment.repository.CandidateRepository;
import com.recruitment.repository.RecruiterRepository;
import com.recruitment.repository.UserRepository;
import com.recruitment.security.JwtService;
import com.recruitment.service.RefreshSessionService;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AuthControllerRecruiterRegistrationTest {
    private final UserRepository users = mock(UserRepository.class);
    private final RecruiterRepository recruiters = mock(RecruiterRepository.class);
    private final RefreshSessionService refreshSessions = mock(RefreshSessionService.class);
    private final AuthController controller = new AuthController(users, mock(CandidateRepository.class),
            recruiters, new JwtService("01234567890123456789012345678901", 86_400_000), refreshSessions);

    @Test
    void storesCompanyNameForRecruiterRegistration() {
        when(users.findByEmail("hr@example.com")).thenReturn(Optional.empty());
        when(users.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(refreshSessions.issue(any(User.class))).thenAnswer(invocation ->
                new RefreshSessionService.IssuedSession(invocation.getArgument(0), "refresh", Instant.now().plusSeconds(60)));
        when(refreshSessions.cookie(any())).thenReturn(ResponseCookie.from("refresh", "refresh").build());
        when(refreshSessions.expiredLegacyCookie()).thenReturn(ResponseCookie.from("refresh", "").maxAge(0).build());

        var response = controller.register(new RegisterRequest("HR Manager", "hr@example.com", "password",
                Role.RECRUITER, "  Example Company  "), null, null);

        var savedRecruiter = org.mockito.ArgumentCaptor.forClass(Recruiter.class);
        verify(recruiters).save(savedRecruiter.capture());
        assertEquals("Example Company", savedRecruiter.getValue().getCompanyName());
        assertEquals(2, response.getHeaders().get(HttpHeaders.SET_COOKIE).size());
    }

    @Test
    void requiresCompanyNameForRecruiterRegistration() {
        when(users.findByEmail("hr@example.com")).thenReturn(Optional.empty());

        assertThrows(ResponseStatusException.class, () -> controller.register(
                new RegisterRequest("HR Manager", "hr@example.com", "password", Role.RECRUITER, "  "), null, null));

        verify(users, never()).save(any(User.class));
    }
}
