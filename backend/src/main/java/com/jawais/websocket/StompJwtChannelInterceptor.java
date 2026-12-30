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

    private static final String CONV_TOPIC_PREFIX = "/topic/conversations/";
    private static final String USER_TOPIC_PREFIX = "/topic/users/";
    private static final String ORG_TOPIC_PREFIX = "/topic/orgs/";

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
        if (destination == null || !destination.startsWith("/topic/")) {
            return;
        }

        if (!(accessor.getUser() instanceof UsernamePasswordAuthenticationToken auth)
                || !(auth.getPrincipal() instanceof AuthenticatedUser user)) {
            throw new MessagingException("Authentication required to subscribe");
        }

        try {
            if (destination.startsWith(CONV_TOPIC_PREFIX)) {
                String rawId = destination.substring(CONV_TOPIC_PREFIX.length()).split("/")[0];
                UUID conversationId = UUID.fromString(rawId);
                conversationService.requireMembership(user, conversationId);
                return;
            }
            if (destination.startsWith(USER_TOPIC_PREFIX)) {
                String rawId = destination.substring(USER_TOPIC_PREFIX.length()).split("/")[0];
                UUID targetUserId = UUID.fromString(rawId);
                if (!user.userId().equals(targetUserId)) {
                    throw new MessagingException("Access denied for user topic: " + destination);
                }
                return;
            }
            if (destination.startsWith(ORG_TOPIC_PREFIX)) {
                String rawId = destination.substring(ORG_TOPIC_PREFIX.length()).split("/")[0];
                UUID targetOrgId = UUID.fromString(rawId);
                if (!user.organizationId().equals(targetOrgId)) {
                    throw new MessagingException("Access denied for org topic: " + destination);
                }
                return;
            }
            throw new MessagingException("Unauthorized destination: " + destination);
        } catch (IllegalArgumentException | ForbiddenException | NotFoundException ex) {
            throw new MessagingException("Access denied for destination: " + destination);
        }
    }
}
