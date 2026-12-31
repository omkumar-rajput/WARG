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
import com.jawais.presence.PresenceService;
import com.jawais.repository.ConversationMemberRepository;
import com.jawais.repository.ConversationRepository;
import com.jawais.repository.OrganizationRepository;
import com.jawais.repository.UserRepository;
import com.jawais.security.AuthenticatedUser;
import org.springframework.jdbc.core.JdbcTemplate;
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
    private final JdbcTemplate jdbcTemplate;
    private final PresenceService presenceService;

    public AdminService(
            OrganizationRepository organizationRepository,
            UserRepository userRepository,
            ConversationRepository conversationRepository,
            ConversationMemberRepository memberRepository,
            JdbcTemplate jdbcTemplate,
            PresenceService presenceService
    ) {
        this.organizationRepository = organizationRepository;
        this.userRepository = userRepository;
        this.conversationRepository = conversationRepository;
        this.memberRepository = memberRepository;
        this.jdbcTemplate = jdbcTemplate;
        this.presenceService = presenceService;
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

        UUID orgId = currentUser.organizationId();

        // 1. Delete 1:1 DIRECT chats involving this member (cascades their messages/members/reads)
        jdbcTemplate.update(
                """
                DELETE FROM conversations c
                WHERE c.organization_id = ?
                  AND c.type = 'DIRECT'
                  AND EXISTS (
                      SELECT 1 FROM conversation_members cm
                      WHERE cm.conversation_id = c.id AND cm.user_id = ?
                  )
                """,
                orgId,
                targetUserId
        );

        // 2. Preserve group channels created by this member by transferring ownership to the admin
        jdbcTemplate.update(
                "UPDATE conversations SET created_by = ? WHERE organization_id = ? AND created_by = ?",
                currentUser.userId(),
                orgId,
                targetUserId
        );

        // 3. Remove messages authored by the deleted user (satisfies messages.sender_id FK; read pointers SET NULL)
        jdbcTemplate.update(
                "DELETE FROM messages WHERE sender_id = ?",
                targetUserId
        );

        // 4. Delete the user (cascades remaining conversation_members & conversation_reads)
        userRepository.delete(target);
        userRepository.flush();

        // 5. Immediately mark them offline across the workspace
        presenceService.markOffline(orgId, targetUserId);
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
