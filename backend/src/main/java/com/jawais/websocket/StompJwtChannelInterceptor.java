package com.jawais.websocket;

import com.jawais.exception.ForbiddenException;
import com.jawais.exception.NotFoundException;
import com.jawais.security.AuthenticatedUser;
import com.jawais.security.JwtService;
import com.jawais.service.ConversationService;
import io.jsonwebtoken.JwtException;
import org.springframework.context.annotation.Lazy;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessagingException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;

@Component
public class StompJwtChannelInterceptor implements ChannelInterceptor {

    private static final String TOPIC_PREFIX = "/topic/conversations/";

    private final JwtService jwtService;
    private final ConversationService conversationService;

    public StompJwtChannelInterceptor(JwtService jwtService, @Lazy ConversationService conversationService) {
        this.jwtService = jwtService;
        this.conversationService = conversationService;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null || accessor.getCommand() == null) {
            return message;
        }

        if (StompCommand.CONNECT.equals(accessor.getCommand())) {
            authenticateConnect(accessor);
        } else if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())) {
            authorizeSubscribe(accessor);
        }

        return message;
    }

    private void authenticateConnect(StompHeaderAccessor accessor) {
        String authHeader = accessor.getFirstNativeHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new MessagingException("Missing Authorization Bearer token");
        }

        try {
            AuthenticatedUser user = jwtService.parseToken(authHeader.substring(7));
            var authorities = List.of(new SimpleGrantedAuthority("ROLE_" + user.role().name()));
            var authentication = new UsernamePasswordAuthenticationToken(user, null, authorities);
            accessor.setUser(authentication);
        } catch (JwtException | IllegalArgumentException ex) {
            throw new MessagingException("Invalid or expired JWT token");
        }
    }

    private void authorizeSubscribe(StompHeaderAccessor accessor) {
        String destination = accessor.getDestination();
        if (destination == null || !destination.startsWith(TOPIC_PREFIX)) {
            return;
        }

        if (!(accessor.getUser() instanceof UsernamePasswordAuthenticationToken auth)
                || !(auth.getPrincipal() instanceof AuthenticatedUser user)) {
            throw new MessagingException("Authentication required to subscribe");
        }

        String rawId = destination.substring(TOPIC_PREFIX.length()).split("/")[0];
        try {
            UUID conversationId = UUID.fromString(rawId);
            conversationService.requireMembership(user, conversationId);
        } catch (IllegalArgumentException | ForbiddenException | NotFoundException ex) {
            throw new MessagingException("Access denied for destination: " + destination);
        }
    }
}
