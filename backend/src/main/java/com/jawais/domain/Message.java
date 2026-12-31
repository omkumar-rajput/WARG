package com.jawais.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "messages")
public class Message {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "conversation_id", nullable = false)
    private Conversation conversation;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sender_id", nullable = false)
    private User sender;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Column(name = "msg_type", nullable = false, length = 16)
    private String msgType = "TEXT";

    @Column(name = "media_mime", length = 64)
    private String mediaMime;

    @Column(name = "media_duration_ms")
    private Integer mediaDurationMs;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    protected Message() {
        // Required by JPA
    }

    public Message(Conversation conversation, User sender, String content) {
        this.conversation = conversation;
        this.sender = sender;
        this.content = content;
        this.msgType = "TEXT";
    }

    public Message(
            Conversation conversation,
            User sender,
            String content,
            String msgType,
            String mediaMime,
            Integer mediaDurationMs
    ) {
        this.conversation = conversation;
        this.sender = sender;
        this.content = content;
        this.msgType = msgType != null ? msgType : "TEXT";
        this.mediaMime = mediaMime;
        this.mediaDurationMs = mediaDurationMs;
    }

    public UUID getId() {
        return id;
    }

    public Conversation getConversation() {
        return conversation;
    }

    public User getSender() {
        return sender;
    }

    public String getContent() {
        return content;
    }

    public String getMsgType() {
        return msgType;
    }

    public String getMediaMime() {
        return mediaMime;
    }

    public Integer getMediaDurationMs() {
        return mediaDurationMs;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
