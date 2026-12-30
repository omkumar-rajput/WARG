package com.jawais.websocket;

import com.jawais.dto.ReadReceiptEvent;
import com.jawais.dto.ReadReceiptRequest;
import com.jawais.dto.TypingEvent;
import com.jawais.security.AuthenticatedUser;
import com.jawais.service.ConversationService;
import jakarta.validation.Valid;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@Controller
public class ChatEventController {

    private final ConversationService conversationService;
    private final SimpMessagingTemplate messagingTemplate;
    private final JdbcTemplate jdbcTemplate;

    public ChatEventController(
            ConversationService conversationService,
            SimpMessagingTemplate messagingTemplate,
            JdbcTemplate jdbcTemplate
    ) {
        this.conversationService = conversationService;
        this.messagingTemplate = messagingTemplate;
        this.jdbcTemplate = jdbcTemplate;
    }

    // Ephemeral typing indicator: never hits PostgreSQL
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
        messagingTemplate.convertAndSend("/topic/conversations/" + conversationId + "/typing", event);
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
        messagingTemplate.convertAndSend("/topic/conversations/" + conversationId + "/read", event);
    }

    private AuthenticatedUser extractUser(Principal principal) {
        if (principal instanceof UsernamePasswordAuthenticationToken auth
                && auth.getPrincipal() instanceof AuthenticatedUser user) {
            return user;
        }
        return null;
    }
}
