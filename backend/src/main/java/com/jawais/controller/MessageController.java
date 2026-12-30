package com.jawais.controller;

import com.jawais.dto.MessagePageResponse;
import com.jawais.dto.MessageResponse;
import com.jawais.dto.SendMessageRequest;
import com.jawais.security.AuthenticatedUser;
import com.jawais.service.MessageService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/conversations/{conversationId}/messages")
public class MessageController {

    private final MessageService messageService;
    private final SimpMessagingTemplate messagingTemplate;

    public MessageController(MessageService messageService, SimpMessagingTemplate messagingTemplate) {
        this.messageService = messageService;
        this.messagingTemplate = messagingTemplate;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MessageResponse send(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID conversationId,
            @Valid @RequestBody SendMessageRequest request
    ) {
        MessageResponse saved = messageService.sendMessage(currentUser, conversationId, request.content());
        messagingTemplate.convertAndSend("/topic/conversations/" + conversationId, saved);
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
