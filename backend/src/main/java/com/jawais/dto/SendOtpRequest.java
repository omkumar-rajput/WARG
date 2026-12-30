package com.jawais.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record SendOtpRequest(
        @NotBlank(message = "Organization slug is required")
        String organizationSlug,

        @NotBlank(message = "Email is required")
        @Email(message = "Email must be valid")
        String email
) {}
