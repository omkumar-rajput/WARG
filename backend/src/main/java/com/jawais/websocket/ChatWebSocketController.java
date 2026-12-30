package com.jawais.websocket;

import com.jawais.dto.MessageResponse;
import com.jawais.dto.RealtimeEvent;
import com.jawais.dto.RealtimeMessagePayload;
import com.jawais.dto.SendMessageRequest;
import com.jawais.pubsub.RedisEventPublisher;
import com.jawais.security.AuthenticatedUser;
import com.jawais.service.ConversationService;
import com.jawais.service.MessageService;
import jakarta.validation.Valid;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.util.List;
import java.util.UUID;

@Controller
public class ChatWebSocketController {

    private final MessageService messageService;
    private final ConversationService conversationService;
    private final RedisEventPublisher eventPublisher;

    public ChatWebSocketController(
            MessageService messageService,
            ConversationService conversationService,
            RedisEventPublisher eventPublisher
    ) {
        this.messageService = messageService;
        this.conversationService = conversationService;
        this.eventPublisher = eventPublisher;
    }

    @MessageMapping("/conversations/{conversationId}/send")
    public void sendMessage(
            @DestinationVariable UUID conversationId,
            @Valid @Payload SendMessageRequest request,
            Principal principal
    ) {
        if (!(principal instanceof UsernamePasswordAuthenticationToken auth)
                || !(auth.getPrincipal() instanceof AuthenticatedUser currentUser)) {
            return;
        }

        MessageResponse saved = messageService.sendMessage(currentUser, conversationId, request.content());
        RealtimeMessagePayload payload = RealtimeMessagePayload.from(saved, request.clientMsgId());
        List<UUID> memberIds = conversationService.getMemberIds(conversationId);

        // Fan out to every member's single personal live stream (updates active + non-active chats instantly)
        eventPublisher.publishToUsers(memberIds, new RealtimeEvent("MESSAGE", conversationId, payload));
        eventPublisher.publish("/topic/conversations/" + conversationId, saved);
    }
}
