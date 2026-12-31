package com.jawais.service;

import com.jawais.domain.Conversation;
import com.jawais.domain.Message;
import com.jawais.domain.Role;
import com.jawais.domain.User;
import com.jawais.dto.MessageResponse;
import com.jawais.exception.ForbiddenException;
import com.jawais.exception.NotFoundException;
import com.jawais.repository.MessageRepository;
import com.jawais.repository.UserRepository;
import com.jawais.security.AuthenticatedUser;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class MessageMediaService {

    private static final int MAX_BYTES = 5 * 1024 * 1024; // 5 MB cap
    private static final Set<String> ALLOWED_IMAGE_TYPES = Set.of(
            "image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"
    );
    private static final Set<String> ALLOWED_AUDIO_TYPES = Set.of(
            "audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg", "audio/wav", "audio/x-m4a", "audio/aac"
    );

    private final ConversationService conversationService;
    private final MessageRepository messageRepository;
    private final UserRepository userRepository;
    private final JdbcTemplate jdbcTemplate;

    public MessageMediaService(
            ConversationService conversationService,
            MessageRepository messageRepository,
            UserRepository userRepository,
            JdbcTemplate jdbcTemplate
    ) {
        this.conversationService = conversationService;
        this.messageRepository = messageRepository;
        this.userRepository = userRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional
    public MessageResponse saveMediaMessage(
            AuthenticatedUser currentUser,
            UUID conversationId,
            String rawType,
            String rawMime,
            byte[] bytes,
            String label,
            Integer durationMs
    ) {
        Conversation conversation = conversationService.requireMembership(currentUser, conversationId);
        if (conversation.isReadOnly() && currentUser.role() == Role.MEMBER) {
            throw new ForbiddenException("Only admins and moderators can post in this announcement channel");
        }
        if (bytes == null || bytes.length == 0) {
            throw new IllegalArgumentException("Media file cannot be empty");
        }
        if (bytes.length > MAX_BYTES) {
            throw new IllegalArgumentException("Media file exceeds the 5 MB limit");
        }

        String msgType = rawType == null ? "" : rawType.trim().toUpperCase();
        String baseMime = normalizeMime(rawMime);

        if ("IMAGE".equals(msgType)) {
            if (!ALLOWED_IMAGE_TYPES.contains(baseMime)) {
                throw new IllegalArgumentException("Unsupported image format: " + baseMime);
            }
        } else if ("AUDIO".equals(msgType)) {
            if (!ALLOWED_AUDIO_TYPES.contains(baseMime)) {
                throw new IllegalArgumentException("Unsupported audio format: " + baseMime);
            }
        } else {
            throw new IllegalArgumentException("Unsupported media type: " + msgType);
        }

        User sender = userRepository.findById(currentUser.userId())
                .orElseThrow(() -> new NotFoundException("User not found"));

        String content = (label != null && !label.isBlank())
                ? label.trim()
                : ("IMAGE".equals(msgType) ? "Photo" : "Voice message");

        Message saved = messageRepository.save(
                new Message(conversation, sender, content, msgType, baseMime, durationMs)
        );
        jdbcTemplate.update(
                "INSERT INTO message_media (message_id, data) VALUES (?, ?)",
                saved.getId(),
                bytes
        );

        return MessageResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public MediaDownload loadMedia(AuthenticatedUser currentUser, UUID conversationId, UUID messageId) {
        conversationService.requireMembership(currentUser, conversationId);

        List<MediaDownload> rows = jdbcTemplate.query(
                """
                SELECT m.media_mime, mm.data
                FROM messages m
                JOIN message_media mm ON mm.message_id = m.id
                WHERE m.id = ? AND m.conversation_id = ?
                """,
                (rs, rowNum) -> new MediaDownload(rs.getString("media_mime"), rs.getBytes("data")),
                messageId,
                conversationId
        );
        if (rows.isEmpty()) {
            throw new NotFoundException("Media not found");
        }
        return rows.get(0);
    }

    private String normalizeMime(String rawMime) {
        if (rawMime == null || rawMime.isBlank()) {
            return "application/octet-stream";
        }
        // Strip codec parameters like "audio/webm;codecs=opus" -> "audio/webm"
        return rawMime.split(";")[0].trim().toLowerCase();
    }

    public record MediaDownload(String contentType, byte[] bytes) {}
}
