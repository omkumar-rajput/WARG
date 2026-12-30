package com.jawais.service;

import com.jawais.domain.Conversation;
import com.jawais.domain.Message;
import com.jawais.domain.Role;
import com.jawais.domain.User;
import com.jawais.dto.MessagePageResponse;
import com.jawais.dto.MessageResponse;
import com.jawais.exception.ForbiddenException;
import com.jawais.exception.NotFoundException;
import com.jawais.repository.MessageRepository;
import com.jawais.repository.UserRepository;
import com.jawais.security.AuthenticatedUser;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

@Service
public class MessageService {

    private static final int DEFAULT_LIMIT = 30;
    private static final int MAX_LIMIT = 100;

    private final ConversationService conversationService;
    private final MessageRepository messageRepository;
    private final UserRepository userRepository;

    public MessageService(
            ConversationService conversationService,
            MessageRepository messageRepository,
            UserRepository userRepository
    ) {
        this.conversationService = conversationService;
        this.messageRepository = messageRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public MessageResponse sendMessage(AuthenticatedUser currentUser, UUID conversationId, String content) {
        Conversation conversation = conversationService.requireMembership(currentUser, conversationId);
        if (conversation.isReadOnly() && currentUser.role() == Role.MEMBER) {
            throw new ForbiddenException("Only admins and moderators can post in this announcement channel");
        }
        User sender = userRepository.findById(currentUser.userId())
                .orElseThrow(() -> new NotFoundException("User not found"));

        Message saved = messageRepository.save(new Message(conversation, sender, content.trim()));
        return MessageResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public MessagePageResponse getHistory(AuthenticatedUser currentUser, UUID conversationId, String cursor, Integer limit) {
        conversationService.requireMembership(currentUser, conversationId);

        int pageSize = limit == null ? DEFAULT_LIMIT : Math.min(Math.max(limit, 1), MAX_LIMIT);
        // Fetch one extra row to determine hasMore without a slow COUNT(*) query
        var pageable = PageRequest.of(0, pageSize + 1);

        List<Message> rows;
        if (cursor == null || cursor.isBlank()) {
            rows = messageRepository.findLatest(conversationId, pageable);
        } else {
            Cursor decoded = decodeCursor(cursor);
            rows = messageRepository.findBeforeCursor(conversationId, decoded.createdAt(), decoded.id(), pageable);
        }

        boolean hasMore = rows.size() > pageSize;
        List<Message> page = hasMore ? rows.subList(0, pageSize) : rows;
        String nextCursor = hasMore ? encodeCursor(page.get(page.size() - 1)) : null;

        List<MessageResponse> responses = page.stream()
                .map(MessageResponse::from)
                .toList();

        return new MessagePageResponse(responses, nextCursor, hasMore);
    }

    private String encodeCursor(Message msg) {
        String raw = msg.getCreatedAt().toString() + "|" + msg.getId();
        return Base64.getUrlEncoder().withoutPadding().encodeToString(raw.getBytes(StandardCharsets.UTF_8));
    }

    private Cursor decodeCursor(String encoded) {
        try {
            String raw = new String(Base64.getUrlDecoder().decode(encoded), StandardCharsets.UTF_8);
            String[] parts = raw.split("\\|");
            if (parts.length != 2) {
                throw new IllegalArgumentException("Invalid cursor format");
            }
            return new Cursor(Instant.parse(parts[0]), UUID.fromString(parts[1]));
        } catch (Exception ex) {
            throw new IllegalArgumentException("Invalid pagination cursor");
        }
    }

    private record Cursor(Instant createdAt, UUID id) {}
}
