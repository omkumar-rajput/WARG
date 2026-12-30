package com.jawais.dto;

import java.time.Instant;
import java.util.UUID;

public record ReadReceiptEvent(
        UUID conversationId,
        UUID userId,
        UUID lastReadMessageId,
        Instant readAt
) {}
