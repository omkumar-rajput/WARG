package com.jawais.dto;

import java.util.UUID;

public record TypingEvent(
        UUID conversationId,
        UUID userId,
        String email,
        boolean typing
) {}
