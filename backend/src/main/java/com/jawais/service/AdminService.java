package com.jawais.service;

import com.jawais.domain.Conversation;
import com.jawais.domain.ConversationMember;
import com.jawais.domain.ConversationType;
import com.jawais.domain.Organization;
import com.jawais.domain.Role;
import com.jawais.domain.User;
import com.jawais.dto.ConversationResponse;
import com.jawais.dto.UserResponse;
import com.jawais.exception.ForbiddenException;
import com.jawais.exception.NotFoundException;
import com.jawais.repository.ConversationMemberRepository;
import com.jawais.repository.ConversationRepository;
import com.jawais.repository.OrganizationRepository;
import com.jawais.repository.UserRepository;
import com.jawais.security.AuthenticatedUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class AdminService {

    private final OrganizationRepository organizationRepository;
    private final UserRepository userRepository;
    private final ConversationRepository conversationRepository;
    private final ConversationMemberRepository memberRepository;

    public AdminService(
            OrganizationRepository organizationRepository,
            UserRepository userRepository,
            ConversationRepository conversationRepository,
            ConversationMemberRepository memberRepository
    ) {
        this.organizationRepository = organizationRepository;
        this.userRepository = userRepository;
        this.conversationRepository = conversationRepository;
        this.memberRepository = memberRepository;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getWorkspaceOverview(AuthenticatedUser currentUser) {
        requireAdmin(currentUser);
        Organization org = organizationRepository.findById(currentUser.organizationId())
                .orElseThrow(() -> new NotFoundException("Workspace not found"));
        int memberCount = userRepository.findAllByOrganizationIdOrderByCreatedAtAsc(org.getId()).size();
        return Map.of(
                "id", org.getId(),
                "name", org.getName(),
                "slug", org.getSlug(),
                "inviteCode", org.getInviteCode(),
                "memberCount", memberCount
        );
    }

    @Transactional
    public Map<String, Object> rotateInviteCode(AuthenticatedUser currentUser) {
        requireAdmin(currentUser);
        Organization org = organizationRepository.findById(currentUser.organizationId())
                .orElseThrow(() -> new NotFoundException("Workspace not found"));
        org.rotateInviteCode();
        organizationRepository.save(org);
        return Map.of("inviteCode", org.getInviteCode());
    }

    @Transactional
    public UserResponse updateUserRole(AuthenticatedUser currentUser, UUID targetUserId, Role newRole) {
        requireAdmin(currentUser);
        if (currentUser.userId().equals(targetUserId) && newRole != Role.ADMIN) {
            throw new IllegalArgumentException("You cannot demote yourself from ADMIN");
        }
        User target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new NotFoundException("User not found"));
        if (!target.getOrganization().getId().equals(currentUser.organizationId())) {
            throw new ForbiddenException("Access denied");
        }
        target.setRole(newRole);
        return UserResponse.from(userRepository.save(target));
    }

    @Transactional
    public void removeMember(AuthenticatedUser currentUser, UUID targetUserId) {
        requireAdmin(currentUser);
        if (currentUser.userId().equals(targetUserId)) {
            throw new IllegalArgumentException("You cannot remove yourself from the workspace");
        }
        User target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new NotFoundException("User not found"));
        if (!target.getOrganization().getId().equals(currentUser.organizationId())) {
            throw new ForbiddenException("Access denied");
        }
        userRepository.delete(target);
    }

    @Transactional
    public ConversationResponse toggleReadOnly(AuthenticatedUser currentUser, UUID conversationId, boolean readOnly) {
        requireAdmin(currentUser);
        Conversation conv = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new NotFoundException("Conversation not found"));
        if (!conv.getOrganization().getId().equals(currentUser.organizationId())) {
            throw new ForbiddenException("Access denied");
        }
        if (conv.getType() != ConversationType.GROUP) {
            throw new IllegalArgumentException("Only group channels can be set to announcement-only");
        }
        conv.setReadOnly(readOnly);
        Conversation saved = conversationRepository.save(conv);
        List<UUID> memberIds = memberRepository.findAllByIdConversationId(saved.getId())
                .stream()
                .map(ConversationMember::getUserId)
                .toList();
        return ConversationResponse.from(saved, memberIds);
    }

    private void requireAdmin(AuthenticatedUser currentUser) {
        if (currentUser == null || currentUser.role() != Role.ADMIN) {
            throw new ForbiddenException("Workspace admin permission required");
        }
    }
}
