package com.jawais.repository;

import com.jawais.domain.ConversationMember;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ConversationMemberRepository extends JpaRepository<ConversationMember, ConversationMember.Id> {

    boolean existsByIdConversationIdAndIdUserId(UUID conversationId, UUID userId);

    List<ConversationMember> findAllByIdConversationId(UUID conversationId);
}
