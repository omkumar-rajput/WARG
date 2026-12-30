package com.jawais.dto;

import java.util.List;

public record MessagePageResponse(
        List<MessageResponse> messages,
        String nextCursor,
        boolean hasMore
) {}
