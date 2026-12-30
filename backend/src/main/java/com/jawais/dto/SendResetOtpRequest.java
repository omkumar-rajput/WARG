package com.jawais.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record SendResetOtpRequest(
        @NotBlank(message = "Workspace ID is required")
        String organizationSlug,

        @NotBlank(message = "Email is required")
        @Email(message = "Please enter a valid email address")
        String email
) {}
