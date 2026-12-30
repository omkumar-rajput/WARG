package com.jawais.dto;

import com.jawais.domain.Role;
import com.jawais.domain.User;

import java.time.Instant;
import java.util.UUID;

public record UserResponse(
        UUID id,
        UUID organizationId,
        String displayName,
        String email,
        Role role,
        Instant createdAt
) {
    public static UserResponse from(User user) {
        return new UserResponse(
                user.getId(),
                user.getOrganization().getId(),
                user.getDisplayName(),
                user.getEmail(),
                user.getRole(),
                user.getCreatedAt()
        );
    }
}
