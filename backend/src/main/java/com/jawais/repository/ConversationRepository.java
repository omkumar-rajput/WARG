package com.jawais.repository;

import com.jawais.domain.Conversation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface ConversationRepository extends JpaRepository<Conversation, UUID> {

    @Query("""
            SELECT c FROM Conversation c
            JOIN ConversationMember m ON m.id.conversationId = c.id
            WHERE c.organization.id = :orgId AND m.id.userId = :userId
            ORDER BY c.createdAt DESC
            """)
    List<Conversation> findAllForUserInOrg(@Param("orgId") UUID orgId, @Param("userId") UUID userId);
}
