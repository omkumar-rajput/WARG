package com.jawais.presence;

import com.jawais.domain.User;
import com.jawais.repository.UserRepository;
import com.jawais.security.AuthenticatedUser;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/presence")
public class PresenceController {

    private final PresenceService presenceService;
    private final UserRepository userRepository;

    public PresenceController(PresenceService presenceService, UserRepository userRepository) {
        this.presenceService = presenceService;
        this.userRepository = userRepository;
    }

    @PostMapping("/heartbeat")
    public Map<String, Object> heartbeat(@AuthenticationPrincipal AuthenticatedUser currentUser) {
        presenceService.heartbeat(currentUser.organizationId(), currentUser.userId());
        return Map.of("status", "online", "ttlSeconds", 15);
    }

    @PostMapping("/offline")
    public Map<String, Object> offline(@AuthenticationPrincipal AuthenticatedUser currentUser) {
        presenceService.markOffline(currentUser.organizationId(), currentUser.userId());
        return Map.of("status", "offline");
    }

    @MessageMapping("/presence/heartbeat")
    public void wsHeartbeat(Principal principal, SimpMessageHeaderAccessor headers) {
        if (principal instanceof UsernamePasswordAuthenticationToken auth
                && auth.getPrincipal() instanceof AuthenticatedUser currentUser) {
            presenceService.heartbeat(currentUser.organizationId(), currentUser.userId(), headers.getSessionId());
        }
    }

    @MessageMapping("/presence/offline")
    public void wsOffline(Principal principal, SimpMessageHeaderAccessor headers) {
        if (principal instanceof UsernamePasswordAuthenticationToken auth
                && auth.getPrincipal() instanceof AuthenticatedUser currentUser) {
            presenceService.sessionDisconnected(currentUser.organizationId(), currentUser.userId(), headers.getSessionId());
        }
    }

    @GetMapping("/online")
    public Set<UUID> getOnlineMembers(@AuthenticationPrincipal AuthenticatedUser currentUser) {
        List<UUID> memberIds = userRepository.findAllByOrganizationIdOrderByCreatedAtAsc(currentUser.organizationId())
                .stream()
                .map(User::getId)
                .toList();
        return presenceService.filterOnline(currentUser.organizationId(), memberIds);
    }
}
