package com.jawais.presence;

import com.jawais.security.AuthenticatedUser;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.security.Principal;

@Component
public class PresenceEventListener {

    private final PresenceService presenceService;

    public PresenceEventListener(PresenceService presenceService) {
        this.presenceService = presenceService;
    }

    @EventListener
    public void onConnected(SessionConnectedEvent event) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());
        Principal principal = event.getUser() != null ? event.getUser() : accessor.getUser();
        AuthenticatedUser user = extractUser(principal);
        if (user != null) {
            presenceService.sessionConnected(user.organizationId(), user.userId(), accessor.getSessionId());
        }
    }

    @EventListener
    public void onDisconnected(SessionDisconnectEvent event) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());
        Principal principal = event.getUser() != null ? event.getUser() : accessor.getUser();
        AuthenticatedUser user = extractUser(principal);
        if (user != null) {
            presenceService.sessionDisconnected(user.organizationId(), user.userId(), accessor.getSessionId());
        }
    }

    private AuthenticatedUser extractUser(Principal principal) {
        if (principal instanceof UsernamePasswordAuthenticationToken auth
                && auth.getPrincipal() instanceof AuthenticatedUser user) {
            return user;
        }
        return null;
    }
}
