package com.jawais.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SendMessageRequest(
        @NotBlank(message = "Message content cannot be empty")
        @Size(max = 4000, message = "Message content must be 4000 characters or fewer")
        String content,

        @Size(max = 100)
        String clientMsgId
) {
    public SendMessageRequest(String content) {
        this(content, null);
    }
}
