package com.jawais.pubsub;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.connection.Message;
import org.springframework.data.redis.connection.MessageListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;

@Component
public class RedisEventSubscriber implements MessageListener {

    private static final Logger log = LoggerFactory.getLogger(RedisEventSubscriber.class);

    private final ObjectMapper objectMapper;
    private final SimpMessagingTemplate messagingTemplate;

    public RedisEventSubscriber(ObjectMapper objectMapper, SimpMessagingTemplate messagingTemplate) {
        this.objectMapper = objectMapper;
        this.messagingTemplate = messagingTemplate;
    }

    @Override
    public void onMessage(Message message, byte[] pattern) {
        try {
            String envelope = new String(message.getBody(), StandardCharsets.UTF_8);
            BroadcastEvent event = objectMapper.readValue(envelope, BroadcastEvent.class);
            Object payload = objectMapper.readValue(event.payloadJson(), Object.class);
            messagingTemplate.convertAndSend(event.destination(), payload);
        } catch (Exception ex) {
            log.error("Failed to process Redis Pub/Sub event", ex);
        }
    }
}
