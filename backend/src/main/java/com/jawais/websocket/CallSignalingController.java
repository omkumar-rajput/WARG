package com.jawais.websocket;

import com.jawais.domain.User;
import com.jawais.dto.CallSignalMessage;
import com.jawais.dto.RealtimeEvent;
import com.jawais.presence.PresenceService;
import com.jawais.pubsub.RedisEventPublisher;
import com.jawais.repository.UserRepository;
import com.jawais.security.AuthenticatedUser;
import com.jawais.service.CallPermissionService;
import com.jawais.service.ConversationService;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Pure WebRTC signaling relay over Redis Pub/Sub (zero DB writes).
 * Enforces a live Redis/WS presence gate on OFFER so offline users never ring.
 */
@Controller
public class CallSignalingController {

    private final ConversationService conversationService;
    private final PresenceService presenceService;
    private final CallPermissionService callPermissionService;
    private final RedisEventPublisher eventPublisher;
    private final UserRepository userRepository;

    public CallSignalingController(
            ConversationService conversationService,
            PresenceService presenceService,
            CallPermissionService callPermissionService,
            RedisEventPublisher eventPublisher,
            UserRepository userRepository
    ) {
        this.conversationService = conversationService;
        this.presenceService = presenceService;
        this.callPermissionService = callPermissionService;
        this.eventPublisher = eventPublisher;
        this.userRepository = userRepository;
    }

    @MessageMapping("/calls/signal")
    public void signal(@Payload CallSignalMessage msg, Principal principal) {
        if (!(principal instanceof UsernamePasswordAuthenticationToken auth)
                || !(auth.getPrincipal() instanceof AuthenticatedUser currentUser)) {
            return;
        }
        if (msg == null || msg.type() == null || msg.conversationId() == null || msg.targetUserId() == null) {
            return;
        }
        if (msg.targetUserId().equals(currentUser.userId())) {
            return;
        }

        // Strict tenant + conversation membership check
        conversationService.requireMembership(currentUser, msg.conversationId());
        List<UUID> memberIds = conversationService.getMemberIds(msg.conversationId());
        if (!memberIds.contains(msg.targetUserId())) {
            return;
        }

        String type = msg.type().trim().toUpperCase();
        String callType = "VIDEO".equalsIgnoreCase(msg.callType()) ? "VIDEO" : "AUDIO";

        // 1. Strict Call Privacy Gate FIRST (checked before presence so unapproved callers cannot probe online status)
        if ("OFFER".equals(type)) {
            var permission = callPermissionService.checkCanCall(currentUser.userId(), msg.targetUserId());
            if (!permission.allowed()) {
                Map<String, Object> deniedPayload = new HashMap<>();
                deniedPayload.put("type", "PERMISSION_DENIED");
                deniedPayload.put("callId", msg.callId());
                deniedPayload.put("callType", callType);
                deniedPayload.put("fromUserId", msg.targetUserId());
                deniedPayload.put("reason", permission.reason());
                deniedPayload.put("canRequest", permission.canRequest());
                eventPublisher.publishToUsers(
                        List.of(currentUser.userId()),
                        new RealtimeEvent("CALL", msg.conversationId(), deniedPayload)
                );
                return;
            }

            // 2. Live Presence Gate: if callee is offline, reply immediately — never ring!
            boolean calleeOnline = presenceService.isOnline(currentUser.organizationId(), msg.targetUserId());
            if (!calleeOnline) {
                Map<String, Object> offlinePayload = new HashMap<>();
                offlinePayload.put("type", "OFFLINE");
                offlinePayload.put("callId", msg.callId());
                offlinePayload.put("callType", callType);
                offlinePayload.put("fromUserId", msg.targetUserId());
                offlinePayload.put("reason", "User is offline");
                eventPublisher.publishToUsers(
                        List.of(currentUser.userId()),
                        new RealtimeEvent("CALL", msg.conversationId(), offlinePayload)
                );
                return;
            }
        }

        String callerName = userRepository.findById(currentUser.userId())
                .map(User::getDisplayName)
                .orElse(currentUser.email());

        Map<String, Object> relay = new HashMap<>();
        relay.put("type", type);
        relay.put("callId", msg.callId());
        relay.put("callType", callType);
        relay.put("fromUserId", currentUser.userId());
        relay.put("fromName", callerName);
        if (msg.sdp() != null) relay.put("sdp", msg.sdp());
        if (msg.candidate() != null) relay.put("candidate", msg.candidate());
        if (msg.reason() != null) relay.put("reason", msg.reason());

        eventPublisher.publishToUsers(
                List.of(msg.targetUserId()),
                new RealtimeEvent("CALL", msg.conversationId(), relay)
        );
    }
}
