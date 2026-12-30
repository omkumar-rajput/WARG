package com.jawais.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CreateOrganizationRequest(
        @NotBlank(message = "Organization name is required")
        @Size(max = 120, message = "Organization name must be 120 characters or fewer")
        String name,

        @NotBlank(message = "Slug is required")
        @Size(min = 2, max = 80, message = "Slug must be between 2 and 80 characters")
        @Pattern(regexp = "^[a-z0-9-]+$", message = "Slug may only contain lowercase letters, numbers, and hyphens")
        String slug
) {}
