package com.jawais.repository;

import com.jawais.domain.ConversationMember;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface ConversationMemberRepository extends JpaRepository<ConversationMember, ConversationMember.Id> {

    boolean existsByIdConversationIdAndIdUserId(UUID conversationId, UUID userId);

    List<ConversationMember> findAllByIdConversationId(UUID conversationId);

    @Query("SELECT cm.id.userId FROM ConversationMember cm WHERE cm.id.conversationId = :conversationId")
    List<UUID> findUserIdsByConversationId(@Param("conversationId") UUID conversationId);
}
