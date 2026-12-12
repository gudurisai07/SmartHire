package com.recruitment.controller;

import com.recruitment.dto.AuthDtos.RefreshRequest;
import com.recruitment.entity.Role;
import com.recruitment.entity.User;
import com.recruitment.repository.CandidateRepository;
import com.recruitment.repository.RecruiterRepository;
import com.recruitment.repository.UserRepository;
import com.recruitment.security.JwtService;
import com.recruitment.service.RefreshSessionService;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseCookie;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AuthControllerMobileRefreshTest {
    private final RefreshSessionService refreshSessions = mock(RefreshSessionService.class);
    private final AuthController controller = new AuthController(
            mock(UserRepository.class),
            mock(CandidateRepository.class),
            mock(RecruiterRepository.class),
            new JwtService("01234567890123456789012345678901", 86_400_000),
            refreshSessions);

    @Test
    void nativeRefreshRotatesTokenFromSecureStoreAndReturnsReplacement() {
        User user = candidate();
        RefreshSessionService.IssuedSession issued = new RefreshSessionService.IssuedSession(
                user, "rotated-native-token", Instant.now().plusSeconds(60));
        when(refreshSessions.rotate("stored-native-token")).thenReturn(issued);
        when(refreshSessions.cookie(any())).thenReturn(ResponseCookie.from("refresh", "rotated").build());
        when(refreshSessions.expiredLegacyCookie()).thenReturn(ResponseCookie.from("refresh", "").maxAge(0).build());

        var response = controller.refresh(null, new RefreshRequest("stored-native-token"), "mobile", null);

        verify(refreshSessions).rotate("stored-native-token");
        assertEquals("rotated-native-token", response.getBody().refreshToken());
    }

    @Test
    void browserRefreshUsesCookieAndDoesNotExposeRefreshTokenInBody() {
        User user = candidate();
        RefreshSessionService.IssuedSession issued = new RefreshSessionService.IssuedSession(
                user, "rotated-cookie-token", Instant.now().plusSeconds(60));
        when(refreshSessions.rotate("browser-cookie-token")).thenReturn(issued);
        when(refreshSessions.cookie(any())).thenReturn(ResponseCookie.from("refresh", "rotated").build());
        when(refreshSessions.expiredLegacyCookie()).thenReturn(ResponseCookie.from("refresh", "").maxAge(0).build());

        var response = controller.refresh("browser-cookie-token", new RefreshRequest(null), null, "https://example.com");

        verify(refreshSessions).rotate("browser-cookie-token");
        assertNull(response.getBody().refreshToken());
    }

    @Test
    void browserCannotRequestNativeRefreshTokenBySpoofingClientHeader() {
        User user = candidate();
        RefreshSessionService.IssuedSession issued = new RefreshSessionService.IssuedSession(
                user, "rotated-cookie-token", Instant.now().plusSeconds(60));
        when(refreshSessions.rotate("browser-cookie-token")).thenReturn(issued);
        when(refreshSessions.cookie(any())).thenReturn(ResponseCookie.from("refresh", "rotated").build());
        when(refreshSessions.expiredLegacyCookie()).thenReturn(ResponseCookie.from("refresh", "").maxAge(0).build());

        var response = controller.refresh("browser-cookie-token",
                new RefreshRequest("spoofed-native-token"), "mobile", "https://example.com");

        verify(refreshSessions).rotate("browser-cookie-token");
        assertNull(response.getBody().refreshToken());
    }

    private User candidate() {
        User user = new User();
        user.setId(9L);
        user.setName("Candidate");
        user.setEmail("candidate@example.com");
        user.setRole(Role.CANDIDATE);
        return user;
    }
}
