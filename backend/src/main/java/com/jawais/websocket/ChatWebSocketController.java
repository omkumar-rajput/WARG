package com.jawais.websocket;

import com.jawais.dto.MessageResponse;
import com.jawais.dto.SendMessageRequest;
import com.jawais.pubsub.RedisEventPublisher;
import com.jawais.security.AuthenticatedUser;
import com.jawais.service.MessageService;
import jakarta.validation.Valid;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.util.UUID;

@Controller
public class ChatWebSocketController {

    private final MessageService messageService;
    private final RedisEventPublisher eventPublisher;

    public ChatWebSocketController(MessageService messageService, RedisEventPublisher eventPublisher) {
        this.messageService = messageService;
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
        eventPublisher.publish("/topic/conversations/" + conversationId, saved);
    }
}
