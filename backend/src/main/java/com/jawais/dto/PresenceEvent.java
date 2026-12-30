package com.jawais.dto;

import java.time.Instant;
import java.util.UUID;

public record PresenceEvent(
        UUID userId,
        boolean online,
        Instant at
) {}
