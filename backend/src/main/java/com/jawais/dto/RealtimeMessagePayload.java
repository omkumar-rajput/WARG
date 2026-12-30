package com.jawais.dto;

import java.time.Instant;
import java.util.UUID;

public record RealtimeMessagePayload(
        UUID id,
        UUID conversationId,
        UUID senderId,
        String senderName,
        String content,
        Instant createdAt,
        String clientMsgId
) {
    public static RealtimeMessagePayload from(MessageResponse m, String clientMsgId) {
        return new RealtimeMessagePayload(
                m.id(),
                m.conversationId(),
                m.senderId(),
                m.senderName(),
                m.content(),
                m.createdAt(),
                clientMsgId
        );
    }
}
