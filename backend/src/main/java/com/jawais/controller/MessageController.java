package com.jawais.controller;

import com.jawais.dto.MessagePageResponse;
import com.jawais.dto.MessageResponse;
import com.jawais.dto.RealtimeEvent;
import com.jawais.dto.RealtimeMessagePayload;
import com.jawais.dto.SendMessageRequest;
import com.jawais.pubsub.RedisEventPublisher;
import com.jawais.security.AuthenticatedUser;
import com.jawais.service.ConversationService;
import com.jawais.service.MessageMediaService;
import com.jawais.service.MessageService;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Duration;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/conversations/{conversationId}/messages")
public class MessageController {

    private final MessageService messageService;
    private final MessageMediaService messageMediaService;
    private final ConversationService conversationService;
    private final RedisEventPublisher eventPublisher;

    public MessageController(
            MessageService messageService,
            MessageMediaService messageMediaService,
            ConversationService conversationService,
            RedisEventPublisher eventPublisher
    ) {
        this.messageService = messageService;
        this.messageMediaService = messageMediaService;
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

    @PostMapping(value = "/media", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public MessageResponse sendMedia(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID conversationId,
            @RequestParam("file") MultipartFile file,
            @RequestParam("type") String type,
            @RequestParam(value = "label", required = false) String label,
            @RequestParam(value = "durationMs", required = false) Integer durationMs,
            @RequestParam(value = "clientMsgId", required = false) String clientMsgId
    ) throws IOException {
        MessageResponse saved = messageMediaService.saveMediaMessage(
                currentUser,
                conversationId,
                type,
                file.getContentType(),
                file.getBytes(),
                label,
                durationMs
        );
        RealtimeMessagePayload payload = RealtimeMessagePayload.from(saved, clientMsgId);
        List<UUID> memberIds = conversationService.getMemberIds(conversationId);

        // Broadcast only compact metadata (~250 bytes); recipients fetch authenticated binary blob on demand
        eventPublisher.publishToUsers(memberIds, new RealtimeEvent("MESSAGE", conversationId, payload));
        eventPublisher.publish("/topic/conversations/" + conversationId, saved);
        return saved;
    }

    @GetMapping("/{messageId}/media")
    public ResponseEntity<byte[]> downloadMedia(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID conversationId,
            @PathVariable UUID messageId
    ) {
        var media = messageMediaService.loadMedia(currentUser, conversationId, messageId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(media.contentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(1)).cachePrivate())
                .body(media.bytes());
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
