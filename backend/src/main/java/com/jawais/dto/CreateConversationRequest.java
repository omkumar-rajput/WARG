package com.jawais.dto;

import com.jawais.domain.ConversationType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

public record CreateConversationRequest(
        @NotNull(message = "Conversation type is required")
        ConversationType type,

        @Size(max = 120, message = "Conversation name must be 120 characters or fewer")
        String name,

        List<UUID> memberIds
) {}
