package com.recruitment.security;

import com.recruitment.entity.Role;
import com.recruitment.entity.User;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;

class JwtServiceTest {
    private static final String SECRET = "01234567890123456789012345678901";

    @Test
    void issuesUniqueTokensForTheSameStableUserIdentity() {
        JwtService jwtService = new JwtService(SECRET, 86_400_000);
        User user = new User();
        user.setId(42L);
        user.setEmail("candidate@example.com");
        user.setRole(Role.CANDIDATE);

        String firstToken = jwtService.generateToken(user);
        String secondToken = jwtService.generateToken(user);
        var key = Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8));
        var firstClaims = Jwts.parser().verifyWith(key).build().parseSignedClaims(firstToken).getPayload();
        var secondClaims = Jwts.parser().verifyWith(key).build().parseSignedClaims(secondToken).getPayload();

        assertNotEquals(firstToken, secondToken);
        assertEquals(firstClaims.getSubject(), secondClaims.getSubject());
        assertEquals("candidate@example.com", firstClaims.getSubject());
        assertNotEquals(firstClaims.getId(), secondClaims.getId());
    }
}
