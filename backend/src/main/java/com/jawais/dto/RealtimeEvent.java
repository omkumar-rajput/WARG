package com.jawais.dto;

import java.util.UUID;

public record RealtimeEvent(
        String type,
        UUID conversationId,
        Object data
) {}
