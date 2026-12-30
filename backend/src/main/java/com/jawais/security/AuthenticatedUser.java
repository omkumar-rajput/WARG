package com.jawais.security;

import com.jawais.domain.Role;

import java.util.UUID;

public record AuthenticatedUser(
        UUID userId,
        UUID organizationId,
        String email,
        Role role
) {}
