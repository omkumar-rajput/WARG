package com.jawais.controller;

import com.jawais.dto.MessagePageResponse;
import com.jawais.dto.MessageResponse;
import com.jawais.dto.RealtimeEvent;
import com.jawais.dto.RealtimeMessagePayload;
import com.jawais.dto.SendMessageRequest;
import com.jawais.pubsub.RedisEventPublisher;
import com.jawais.security.AuthenticatedUser;
import com.jawais.service.ConversationService;
import com.jawais.service.MessageService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/conversations/{conversationId}/messages")
public class MessageController {

    private final MessageService messageService;
    private final ConversationService conversationService;
    private final RedisEventPublisher eventPublisher;

    public MessageController(
            MessageService messageService,
            ConversationService conversationService,
            RedisEventPublisher eventPublisher
    ) {
        this.messageService = messageService;
        this.conversationService = conversationService;
        this.eventPublisher = eventPublisher;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MessageResponse send(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID conversationId,
            @Valid @RequestBody SendMessageRequest request
    ) {
        MessageResponse saved = messageService.sendMessage(currentUser, conversationId, request.content());
        RealtimeMessagePayload payload = RealtimeMessagePayload.from(saved, request.clientMsgId());
        List<UUID> memberIds = conversationService.getMemberIds(conversationId);

        eventPublisher.publishToUsers(memberIds, new RealtimeEvent("MESSAGE", conversationId, payload));
        eventPublisher.publish("/topic/conversations/" + conversationId, saved);
        return saved;
    }

    @GetMapping
    public MessagePageResponse history(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID conversationId,
            @RequestParam(required = false) String cursor,
            @RequestParam(required = false) Integer limit
    ) {
        return messageService.getHistory(currentUser, conversationId, cursor, limit);
    }
}
