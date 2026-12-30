package com.jawais.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.io.Serializable;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "conversation_members")
public class ConversationMember {

    @EmbeddedId
    private Id id;

    @Column(name = "joined_at", nullable = false, updatable = false)
    private Instant joinedAt = Instant.now();

    protected ConversationMember() {
        // Required by JPA
    }

    public ConversationMember(UUID conversationId, UUID userId) {
        this.id = new Id(conversationId, userId);
    }

    public UUID getConversationId() {
        return id.conversationId;
    }

    public UUID getUserId() {
        return id.userId;
    }

    public Instant getJoinedAt() {
        return joinedAt;
    }

    @Embeddable
    public static class Id implements Serializable {
        @Column(name = "conversation_id", nullable = false)
        private UUID conversationId;

        @Column(name = "user_id", nullable = false)
        private UUID userId;

        protected Id() {
        }

        public Id(UUID conversationId, UUID userId) {
            this.conversationId = conversationId;
            this.userId = userId;
        }

        @Override
        public boolean equals(Object o) {
            if (this == o) return true;
            if (!(o instanceof Id other)) return false;
            return Objects.equals(conversationId, other.conversationId)
                    && Objects.equals(userId, other.userId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(conversationId, userId);
        }
    }
}
