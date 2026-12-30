package com.jawais.pubsub;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

@Service
public class RedisEventPublisher {

    public static final String CHANNEL = "jawais:broadcast";

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;

    public RedisEventPublisher(StringRedisTemplate redisTemplate, ObjectMapper objectMapper) {
        this.redisTemplate = redisTemplate;
        this.objectMapper = objectMapper;
    }

    public void publish(String destination, Object payload) {
        try {
            String payloadJson = objectMapper.writeValueAsString(payload);
            String envelope = objectMapper.writeValueAsString(new BroadcastEvent(destination, payloadJson));
            redisTemplate.convertAndSend(CHANNEL, envelope);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Failed to serialize broadcast event for " + destination, ex);
        }
    }
}
