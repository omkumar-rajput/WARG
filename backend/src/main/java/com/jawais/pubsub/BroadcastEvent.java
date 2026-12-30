package com.jawais.pubsub;

public record BroadcastEvent(
        String destination,
        String payloadJson
) {}
