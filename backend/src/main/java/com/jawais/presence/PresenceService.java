package com.jawais.presence;

import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class PresenceService {

    private static final Duration PRESENCE_TTL = Duration.ofSeconds(30);

    private final StringRedisTemplate redisTemplate;

    public PresenceService(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    public void heartbeat(UUID organizationId, UUID userId) {
        String key = presenceKey(organizationId, userId);
        redisTemplate.opsForValue().set(key, Instant.now().toString(), PRESENCE_TTL);
    }

    public void markOffline(UUID organizationId, UUID userId) {
        redisTemplate.delete(presenceKey(organizationId, userId));
    }

    public boolean isOnline(UUID organizationId, UUID userId) {
        return Boolean.TRUE.equals(redisTemplate.hasKey(presenceKey(organizationId, userId)));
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
        if (values != null) {
            for (int i = 0; i < userIds.size(); i++) {
                if (values.get(i) != null) {
                    online.add(userIds.get(i));
                }
            }
        }
        return online;
    }

    private String presenceKey(UUID organizationId, UUID userId) {
        return "presence:" + organizationId + ":" + userId;
    }
}
