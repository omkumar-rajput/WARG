package com.jawais.security;

import com.jawais.domain.Organization;
import com.jawais.domain.Role;
import com.jawais.domain.User;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class JwtServiceTest {

    private static final String TEST_SECRET = "test-secret-key-that-is-definitely-at-least-32-bytes-long";

    @Test
    void generateAndParseToken_preservesAllClaims() {
        JwtService jwtService = new JwtService(TEST_SECRET, 60);

        Organization org = new Organization("Apex JEE", "apex-jee");
        UUID orgId = UUID.randomUUID();
        ReflectionTestUtils.setField(org, "id", orgId);

        User user = new User(org, "Om Admin", "om@apex.edu", "hashed", Role.ADMIN);
        UUID userId = UUID.randomUUID();
        ReflectionTestUtils.setField(user, "id", userId);

        String token = jwtService.generateToken(user);
        AuthenticatedUser parsed = jwtService.parseToken(token);

        assertThat(parsed.userId()).isEqualTo(userId);
        assertThat(parsed.organizationId()).isEqualTo(orgId);
        assertThat(parsed.email()).isEqualTo("om@apex.edu");
        assertThat(parsed.role()).isEqualTo(Role.ADMIN);
    }
}
