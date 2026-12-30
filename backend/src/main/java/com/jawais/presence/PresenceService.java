package com.jawais.presence;

import com.jawais.dto.PresenceEvent;
import com.jawais.pubsub.RedisEventPublisher;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;

@Service
public class PresenceService {

    private static final Duration PRESENCE_TTL = Duration.ofSeconds(15);

    private final StringRedisTemplate redisTemplate;
    private final RedisEventPublisher eventPublisher;
    private final ConcurrentHashMap<String, Set<String>> activeSessions = new ConcurrentHashMap<>();

    public PresenceService(StringRedisTemplate redisTemplate, RedisEventPublisher eventPublisher) {
        this.redisTemplate = redisTemplate;
        this.eventPublisher = eventPublisher;
    }

    public void sessionConnected(UUID organizationId, UUID userId, String sessionId) {
        String key = presenceKey(organizationId, userId);
        AtomicBoolean becameOnline = new AtomicBoolean(false);
        activeSessions.compute(key, (k, existing) -> {
            Set<String> sessions = existing != null ? existing : ConcurrentHashMap.newKeySet();
            if (sessions.isEmpty()) {
                becameOnline.set(true);
            }
            if (sessionId != null) {
                sessions.add(sessionId);
            }
            return sessions;
        });

        Boolean wasOfflineInRedis = redisTemplate.opsForValue().setIfAbsent(key, Instant.now().toString(), PRESENCE_TTL);
        if (!Boolean.TRUE.equals(wasOfflineInRedis)) {
            redisTemplate.expire(key, PRESENCE_TTL);
        }
        if (becameOnline.get() || Boolean.TRUE.equals(wasOfflineInRedis)) {
            broadcastPresence(organizationId, userId, true);
        }
    }

    public void sessionDisconnected(UUID organizationId, UUID userId, String sessionId) {
        String key = presenceKey(organizationId, userId);
        AtomicBoolean becameOffline = new AtomicBoolean(false);
        activeSessions.computeIfPresent(key, (k, sessions) -> {
            if (sessionId != null) {
                sessions.remove(sessionId);
            }
            if (sessions.isEmpty()) {
                becameOffline.set(true);
                return null;
            }
            return sessions;
        });

        if (becameOffline.get()) {
            redisTemplate.delete(key);
            broadcastPresence(organizationId, userId, false);
        }
    }

    public void heartbeat(UUID organizationId, UUID userId) {
        heartbeat(organizationId, userId, null);
    }

    public void heartbeat(UUID organizationId, UUID userId, String sessionId) {
        String key = presenceKey(organizationId, userId);
        if (sessionId != null) {
            activeSessions.compute(key, (k, existing) -> {
                Set<String> sessions = existing != null ? existing : ConcurrentHashMap.newKeySet();
                sessions.add(sessionId);
                return sessions;
            });
        }
        Boolean wasAbsent = redisTemplate.opsForValue().setIfAbsent(key, Instant.now().toString(), PRESENCE_TTL);
        if (!Boolean.TRUE.equals(wasAbsent)) {
            redisTemplate.opsForValue().set(key, Instant.now().toString(), PRESENCE_TTL);
        } else {
            broadcastPresence(organizationId, userId, true);
        }
    }

    public void markOffline(UUID organizationId, UUID userId) {
        String key = presenceKey(organizationId, userId);
        activeSessions.remove(key);
        redisTemplate.delete(key);
        broadcastPresence(organizationId, userId, false);
    }

    public boolean isOnline(UUID organizationId, UUID userId) {
        String key = presenceKey(organizationId, userId);
        Set<String> local = activeSessions.get(key);
        if (local != null && !local.isEmpty()) {
            return true;
        }
        return Boolean.TRUE.equals(redisTemplate.hasKey(key));
    }

    public Set<UUID> filterOnline(UUID organizationId, List<UUID> userIds) {
        if (userIds.isEmpty()) {
            return Set.of();
        }
        List<String> keys = userIds.stream()
                .map(id -> presenceKey(organizationId, id))
                .toList();
        List<String> values = redisTemplate.opsForValue().multiGet(keys);

        Set<UUID> online = new HashSet<>();
        for (int i = 0; i < userIds.size(); i++) {
            UUID userId = userIds.get(i);
            Set<String> local = activeSessions.get(keys.get(i));
            boolean hasLocalSession = local != null && !local.isEmpty();
            boolean hasRedisKey = values != null && values.get(i) != null;
            if (hasLocalSession || hasRedisKey) {
                online.add(userId);
            }
        }
        return online;
    }

    private void broadcastPresence(UUID organizationId, UUID userId, boolean online) {
        eventPublisher.publish(
                "/topic/orgs/" + organizationId + "/presence",
                new PresenceEvent(userId, online, Instant.now())
        );
    }

    private String presenceKey(UUID organizationId, UUID userId) {
        return "presence:" + organizationId + ":" + userId;
    }
}
