package com.jawais.dto;

import com.jawais.domain.Conversation;
import com.jawais.domain.ConversationType;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record ConversationResponse(
        UUID id,
        UUID organizationId,
        ConversationType type,
        String name,
        boolean readOnly,
        UUID createdBy,
        List<UUID> memberIds,
        Instant createdAt,
        String lastMessage,
        UUID lastMessageSenderId,
        Instant lastMessageAt
) {
    public static ConversationResponse from(Conversation c, List<UUID> memberIds) {
        return new ConversationResponse(
                c.getId(),
                c.getOrganization().getId(),
                c.getType(),
                c.getName(),
                c.isReadOnly(),
                c.getCreatedBy().getId(),
                memberIds,
                c.getCreatedAt(),
                null,
                null,
                c.getCreatedAt()
        );
    }

    public static ConversationResponse from(
            Conversation c,
            List<UUID> memberIds,
            String lastMessage,
            UUID lastMessageSenderId,
            Instant lastMessageAt
    ) {
        return new ConversationResponse(
                c.getId(),
                c.getOrganization().getId(),
                c.getType(),
                c.getName(),
                c.isReadOnly(),
                c.getCreatedBy().getId(),
                memberIds,
                c.getCreatedAt(),
                lastMessage,
                lastMessageSenderId,
                lastMessageAt != null ? lastMessageAt : c.getCreatedAt()
        );
    }
}
