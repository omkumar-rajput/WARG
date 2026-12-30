package com.jawais.websocket;

import com.jawais.dto.ReadReceiptEvent;
import com.jawais.dto.ReadReceiptRequest;
import com.jawais.dto.RealtimeEvent;
import com.jawais.dto.TypingEvent;
import com.jawais.pubsub.RedisEventPublisher;
import com.jawais.security.AuthenticatedUser;
import com.jawais.service.ConversationService;
import jakarta.validation.Valid;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Controller
public class ChatEventController {

    private final ConversationService conversationService;
    private final RedisEventPublisher eventPublisher;
    private final JdbcTemplate jdbcTemplate;

    public ChatEventController(
            ConversationService conversationService,
            RedisEventPublisher eventPublisher,
            JdbcTemplate jdbcTemplate
    ) {
        this.conversationService = conversationService;
        this.eventPublisher = eventPublisher;
        this.jdbcTemplate = jdbcTemplate;
    }

    // Ephemeral typing indicator: never hits PostgreSQL message table
    @MessageMapping("/conversations/{conversationId}/typing")
    public void typing(
            @DestinationVariable UUID conversationId,
            @Payload Map<String, Boolean> payload,
            Principal principal
    ) {
        AuthenticatedUser currentUser = extractUser(principal);
        if (currentUser == null) {
            return;
        }
        conversationService.requireMembership(currentUser, conversationId);

        boolean isTyping = Boolean.TRUE.equals(payload.get("typing"));
        TypingEvent event = new TypingEvent(conversationId, currentUser.userId(), currentUser.email(), isTyping);
        List<UUID> recipients = conversationService.getMemberIds(conversationId).stream()
                .filter(id -> !id.equals(currentUser.userId()))
                .toList();

        eventPublisher.publishToUsers(recipients, new RealtimeEvent("TYPING", conversationId, event));
        eventPublisher.publish("/topic/conversations/" + conversationId + "/typing", event);
    }

    // Upserts the member's last-read pointer in Postgres and broadcasts live read receipt
    @MessageMapping("/conversations/{conversationId}/read")
    public void markRead(
            @DestinationVariable UUID conversationId,
            @Valid @Payload ReadReceiptRequest request,
            Principal principal
    ) {
        AuthenticatedUser currentUser = extractUser(principal);
        if (currentUser == null) {
            return;
        }
        conversationService.requireMembership(currentUser, conversationId);

        Instant now = Instant.now();
        jdbcTemplate.update(
                """
                INSERT INTO conversation_reads (conversation_id, user_id, last_read_message_id, last_read_at)
                VALUES (?, ?, ?, now())
                ON CONFLICT (conversation_id, user_id)
                DO UPDATE SET last_read_message_id = EXCLUDED.last_read_message_id,
                              last_read_at = now()
                """,
                conversationId,
                currentUser.userId(),
                request.messageId()
        );

        ReadReceiptEvent event = new ReadReceiptEvent(conversationId, currentUser.userId(), request.messageId(), now);
        List<UUID> recipients = conversationService.getMemberIds(conversationId).stream()
                .filter(id -> !id.equals(currentUser.userId()))
                .toList();

        eventPublisher.publishToUsers(recipients, new RealtimeEvent("READ", conversationId, event));
        eventPublisher.publish("/topic/conversations/" + conversationId + "/read", event);
    }

    private AuthenticatedUser extractUser(Principal principal) {
        if (principal instanceof UsernamePasswordAuthenticationToken auth
                && auth.getPrincipal() instanceof AuthenticatedUser user) {
            return user;
        }
        return null;
    }
}
