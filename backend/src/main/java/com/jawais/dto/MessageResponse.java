package com.jawais.dto;

import com.jawais.domain.Message;

import java.time.Instant;
import java.util.UUID;

public record MessageResponse(
        UUID id,
        UUID conversationId,
        UUID senderId,
        String senderName,
        String content,
        String msgType,
        String mediaMime,
        Integer mediaDurationMs,
        String mediaUrl,
        Instant createdAt
) {
    public static MessageResponse from(Message m) {
        String type = m.getMsgType() != null ? m.getMsgType() : "TEXT";
        boolean hasMedia = "IMAGE".equals(type) || "AUDIO".equals(type);
        String url = hasMedia ? "/api/conversations/" + m.getConversation().getId() + "/messages/" + m.getId() + "/media" : null;
        return new MessageResponse(
                m.getId(),
                m.getConversation().getId(),
                m.getSender().getId(),
                m.getSender().getDisplayName(),
                m.getContent(),
                type,
                m.getMediaMime(),
                m.getMediaDurationMs(),
                url,
                m.getCreatedAt()
        );
    }
}
