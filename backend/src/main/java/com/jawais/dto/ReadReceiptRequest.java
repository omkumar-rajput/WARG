package com.jawais.dto;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record ReadReceiptRequest(
        @NotNull(message = "messageId is required")
        UUID messageId
) {}
