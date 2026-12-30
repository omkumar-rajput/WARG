package com.jawais.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record SendOrgOtpRequest(
        @NotBlank(message = "Workspace slug is required")
        @Size(min = 2, max = 80, message = "Slug must be between 2 and 80 characters")
        @Pattern(regexp = "^[a-z0-9-]+$", message = "Slug may only contain lowercase letters, numbers, and hyphens")
        String organizationSlug,

        @NotBlank(message = "Email is required")
        @Email(message = "Email must be valid")
        String email
) {}
