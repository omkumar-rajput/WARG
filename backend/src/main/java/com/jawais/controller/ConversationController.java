package com.jawais.controller;

import com.jawais.dto.ConversationResponse;
import com.jawais.dto.CreateConversationRequest;
import com.jawais.dto.RealtimeEvent;
import com.jawais.pubsub.RedisEventPublisher;
import com.jawais.security.AuthenticatedUser;
import com.jawais.service.ConversationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/conversations")
public class ConversationController {

    private final ConversationService conversationService;
    private final RedisEventPublisher eventPublisher;

    public ConversationController(ConversationService conversationService, RedisEventPublisher eventPublisher) {
        this.conversationService = conversationService;
        this.eventPublisher = eventPublisher;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ConversationResponse create(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @Valid @RequestBody CreateConversationRequest request
    ) {
        ConversationResponse created = conversationService.create(currentUser, request);
        // Notify every member in real time after commit so new chats appear instantly on all devices
        eventPublisher.publishToUsers(
                created.memberIds(),
                new RealtimeEvent("CONVERSATION_CREATED", created.id(), created)
        );
        return created;
    }

    @GetMapping
    public List<ConversationResponse> listMine(@AuthenticationPrincipal AuthenticatedUser currentUser) {
        return conversationService.listMine(currentUser);
    }
}
