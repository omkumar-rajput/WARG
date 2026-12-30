package com.jawais.service;

import com.jawais.domain.Conversation;
import com.jawais.domain.ConversationMember;
import com.jawais.domain.ConversationType;
import com.jawais.domain.Message;
import com.jawais.domain.User;
import com.jawais.dto.ConversationResponse;
import com.jawais.dto.CreateConversationRequest;
import com.jawais.exception.ForbiddenException;
import com.jawais.exception.NotFoundException;
import com.jawais.repository.ConversationMemberRepository;
import com.jawais.repository.ConversationRepository;
import com.jawais.repository.MessageRepository;
import com.jawais.repository.UserRepository;
import com.jawais.security.AuthenticatedUser;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class ConversationService {

    private final ConversationRepository conversationRepository;
    private final ConversationMemberRepository memberRepository;
    private final UserRepository userRepository;
    private final MessageRepository messageRepository;

    public ConversationService(
            ConversationRepository conversationRepository,
            ConversationMemberRepository memberRepository,
            UserRepository userRepository,
            MessageRepository messageRepository
    ) {
        this.conversationRepository = conversationRepository;
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
        this.messageRepository = messageRepository;
    }

    @Transactional
    public ConversationResponse create(AuthenticatedUser currentUser, CreateConversationRequest request) {
        User creator = userRepository.findById(currentUser.userId())
                .orElseThrow(() -> new NotFoundException("User not found"));

        if (request.type() == ConversationType.GROUP && (request.name() == null || request.name().isBlank())) {
            throw new IllegalArgumentException("Group conversation name is required");
        }

        Set<UUID> allMemberIds = new LinkedHashSet<>();
        allMemberIds.add(currentUser.userId());
        if (request.memberIds() != null) {
            allMemberIds.addAll(request.memberIds());
        }

        if (request.type() == ConversationType.DIRECT && allMemberIds.size() != 2) {
            throw new IllegalArgumentException("Direct conversation must have exactly 2 distinct members");
        }

        // Verify every invited member belongs to the SAME organization (strict tenant isolation)
        for (UUID memberId : allMemberIds) {
            User member = userRepository.findById(memberId)
                    .orElseThrow(() -> new NotFoundException("User not found: " + memberId));
            if (!member.getOrganization().getId().equals(currentUser.organizationId())) {
                throw new ForbiddenException("Cannot add users from another organization");
            }
        }

        String name = request.type() == ConversationType.GROUP ? request.name().trim() : null;
        Conversation conversation = conversationRepository.save(
                new Conversation(creator.getOrganization(), request.type(), name, creator)
        );

        for (UUID memberId : allMemberIds) {
            memberRepository.save(new ConversationMember(conversation.getId(), memberId));
        }

        return ConversationResponse.from(conversation, List.copyOf(allMemberIds));
    }

    @Transactional(readOnly = true)
    public List<ConversationResponse> listMine(AuthenticatedUser currentUser) {
        var latestOne = PageRequest.of(0, 1);
        return conversationRepository.findAllForUserInOrg(currentUser.organizationId(), currentUser.userId())
                .stream()
                .map(c -> {
                    List<UUID> memberIds = memberRepository.findUserIdsByConversationId(c.getId());
                    List<Message> latest = messageRepository.findLatest(c.getId(), latestOne);
                    if (latest.isEmpty()) {
                        return ConversationResponse.from(c, memberIds);
                    }
                    Message last = latest.get(0);
                    return ConversationResponse.from(
                            c,
                            memberIds,
                            last.getContent(),
                            last.getSender().getId(),
                            last.getCreatedAt()
                    );
                })
                .sorted(Comparator.comparing(ConversationResponse::lastMessageAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<UUID> getMemberIds(UUID conversationId) {
        return memberRepository.findUserIdsByConversationId(conversationId);
    }

    @Transactional(readOnly = true)
    public Conversation requireMembership(AuthenticatedUser currentUser, UUID conversationId) {
        Conversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new NotFoundException("Conversation not found"));

        if (!conversation.getOrganization().getId().equals(currentUser.organizationId())) {
            throw new ForbiddenException("Access denied");
        }
        if (!memberRepository.existsByIdConversationIdAndIdUserId(conversationId, currentUser.userId())) {
            throw new ForbiddenException("You are not a member of this conversation");
        }
        return conversation;
    }
}
