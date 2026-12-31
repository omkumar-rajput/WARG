package com.jawais.dto;

import java.util.UUID;

public record CallSignalMessage(
        String type,
        UUID conversationId,
        UUID targetUserId,
        String callId,
        String callType,
        Object sdp,
        Object candidate,
        String reason
) {}
