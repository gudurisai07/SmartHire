package com.recruitment.service;

import com.recruitment.entity.RefreshSession;
import com.recruitment.entity.Role;
import com.recruitment.entity.User;
import com.recruitment.repository.RefreshSessionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class RefreshSessionServiceTest {
    private final RefreshSessionRepository sessions = mock(RefreshSessionRepository.class);
    private final RefreshSessionService service = new RefreshSessionService(sessions, 30_000, false, "Lax");
    private final User user = new User();

    @BeforeEach
    void setUp() {
        user.setId(7L);
        user.setEmail("candidate@example.com");
        user.setRole(Role.CANDIDATE);
    }

    @Test
    void issuesOpaqueRefreshTokenAndStoresOnlyItsHash() throws Exception {
        RefreshSessionService.IssuedSession issued = service.issue(user);
        var saved = org.mockito.ArgumentCaptor.forClass(RefreshSession.class);

        verify(sessions).save(saved.capture());
        assertNotEquals(issued.refreshToken(), saved.getValue().getTokenHash());
        assertEquals(hash(issued.refreshToken()), saved.getValue().getTokenHash());
        assertEquals(user, saved.getValue().getUser());
    }

    @Test
    void rotatesValidTokenAndInvalidatesThePreviousToken() throws Exception {
        String oldToken = "existing-refresh-token";
        RefreshSession current = new RefreshSession();
        current.setUser(user);
        current.setTokenHash(hash(oldToken));
        current.setTokenVersion(user.getTokenVersion());
        current.setExpiresAt(Instant.now().plusSeconds(60));
        when(sessions.findByTokenHash(hash(oldToken))).thenReturn(Optional.of(current));

        RefreshSessionService.IssuedSession next = service.rotate(oldToken);

        verify(sessions).delete(current);
        verify(sessions).save(any(RefreshSession.class));
        assertNotEquals(oldToken, next.refreshToken());
    }

    @Test
    void rejectsRefreshTokenWhenUserTokenVersionHasChanged() throws Exception {
        String oldToken = "existing-refresh-token";
        RefreshSession current = new RefreshSession();
        current.setUser(user);
        current.setTokenHash(hash(oldToken));
        current.setTokenVersion(0);
        current.setExpiresAt(Instant.now().plusSeconds(60));
        user.setTokenVersion(1);
        when(sessions.findByTokenHash(hash(oldToken))).thenReturn(Optional.of(current));

        assertThrows(org.springframework.web.server.ResponseStatusException.class,
                () -> service.rotate(oldToken));
        verify(sessions, never()).save(any(RefreshSession.class));
    }

    @Test
    void partitionsSecureCrossSiteRefreshCookiesAndTheirRemovalCookie() {
        RefreshSessionService crossSiteService = new RefreshSessionService(sessions, 30_000, true, "None");
        RefreshSessionService.IssuedSession issued = crossSiteService.issue(user);

        assertTrue(crossSiteService.cookie(issued).toString().contains("; Partitioned"));
        assertTrue(crossSiteService.expiredCookie().toString().contains("; Partitioned"));
        org.junit.jupiter.api.Assertions.assertFalse(
                crossSiteService.expiredLegacyCookie().toString().contains("; Partitioned"));
    }

    private static String hash(String token) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                .digest(token.getBytes(StandardCharsets.UTF_8)));
    }
}
