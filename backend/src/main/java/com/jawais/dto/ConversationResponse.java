package com.jawais.dto;

import com.jawais.domain.Conversation;
import com.jawais.domain.ConversationType;

import java.time.Instant;
import java.util.UUID;

public record ConversationResponse(
        UUID id,
        UUID organizationId,
        ConversationType type,
        String name,
        UUID createdBy,
        Instant createdAt
) {
    public static ConversationResponse from(Conversation c) {
        return new ConversationResponse(
                c.getId(),
                c.getOrganization().getId(),
                c.getType(),
                c.getName(),
                c.getCreatedBy().getId(),
                c.getCreatedAt()
        );
    }
}
