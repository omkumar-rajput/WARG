package com.jawais.controller;

import com.jawais.dto.ConversationResponse;
import com.jawais.dto.CreateConversationRequest;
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

    public ConversationController(ConversationService conversationService) {
        this.conversationService = conversationService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ConversationResponse create(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @Valid @RequestBody CreateConversationRequest request
    ) {
        return conversationService.create(currentUser, request);
    }

    @GetMapping
    public List<ConversationResponse> listMine(@AuthenticationPrincipal AuthenticatedUser currentUser) {
        return conversationService.listMine(currentUser);
    }
}
