package com.jawais.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record FoundWorkspaceRequest(
        @NotBlank(message = "Organization name is required")
        @Size(max = 120, message = "Organization name must be 120 characters or fewer")
        String organizationName,

        @NotBlank(message = "Workspace slug is required")
        @Size(min = 2, max = 80, message = "Slug must be between 2 and 80 characters")
        @Pattern(regexp = "^[a-z0-9-]+$", message = "Slug may only contain lowercase letters, numbers, and hyphens")
        String organizationSlug,

        @NotBlank(message = "Admin name is required")
        @Size(max = 100, message = "Display name must be 100 characters or fewer")
        String displayName,

        @NotBlank(message = "Email is required")
        @Email(message = "Email must be valid")
        String email,

        @NotBlank(message = "Password is required")
        @Size(min = 8, max = 72, message = "Password must be between 8 and 72 characters")
        String password,

        @NotBlank(message = "Verification OTP is required")
        @Size(min = 6, max = 6, message = "Verification OTP must be 6 digits")
        String otp
) {}
