package com.jawais.service;

import com.jawais.domain.User;
import com.jawais.dto.RealtimeEvent;
import com.jawais.exception.ForbiddenException;
import com.jawais.exception.NotFoundException;
import com.jawais.pubsub.RedisEventPublisher;
import com.jawais.repository.UserRepository;
import com.jawais.security.AuthenticatedUser;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class CallPermissionService {

    private static final Set<String> VALID_POLICIES = Set.of("ALLOWLIST", "EVERYONE", "NOBODY");

    private final UserRepository userRepository;
    private final JdbcTemplate jdbcTemplate;
    private final RedisEventPublisher eventPublisher;

    public CallPermissionService(
            UserRepository userRepository,
            JdbcTemplate jdbcTemplate,
            RedisEventPublisher eventPublisher
    ) {
        this.userRepository = userRepository;
        this.jdbcTemplate = jdbcTemplate;
        this.eventPublisher = eventPublisher;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getMySettings(AuthenticatedUser currentUser) {
        User me = userRepository.findById(currentUser.userId())
                .orElseThrow(() -> new NotFoundException("User not found"));
        List<UUID> allowedCallerIds = jdbcTemplate.query(
                "SELECT allowed_caller_id FROM call_permissions WHERE owner_id = ?",
                (rs, rowNum) -> (UUID) rs.getObject("allowed_caller_id"),
                currentUser.userId()
        );
        // Also return the list of org peers who allow ME to call them right now
        List<UUID> canCallUserIds = jdbcTemplate.query(
                """
                SELECT u.id FROM users u
                WHERE u.organization_id = ? AND u.id <> ?
                  AND (
                      u.call_policy = 'EVERYONE'
                      OR (u.call_policy = 'ALLOWLIST' AND EXISTS (
                          SELECT 1 FROM call_permissions cp
                          WHERE cp.owner_id = u.id AND cp.allowed_caller_id = ?
                      ))
                  )
                """,
                (rs, rowNum) -> (UUID) rs.getObject("id"),
                currentUser.organizationId(),
                currentUser.userId(),
                currentUser.userId()
        );
        return Map.of(
                "policy", me.getCallPolicy(),
                "allowedCallerIds", allowedCallerIds,
                "canCallUserIds", canCallUserIds
        );
    }

    @Transactional
    public Map<String, Object> updatePolicy(AuthenticatedUser currentUser, String rawPolicy) {
        String policy = rawPolicy == null ? "" : rawPolicy.trim().toUpperCase();
        if (!VALID_POLICIES.contains(policy)) {
            throw new IllegalArgumentException("Invalid call policy. Use ALLOWLIST, EVERYONE, or NOBODY.");
        }
        User me = userRepository.findById(currentUser.userId())
                .orElseThrow(() -> new NotFoundException("User not found"));
        me.setCallPolicy(policy);
        userRepository.save(me);

        // Broadcast updated callability to all org members live
        List<UUID> peers = userRepository.findAllByOrganizationIdOrderByCreatedAtAsc(currentUser.organizationId())
                .stream()
                .map(User::getId)
                .filter(id -> !id.equals(currentUser.userId()))
                .toList();
        List<UUID> explicitAllowed = jdbcTemplate.query(
                "SELECT allowed_caller_id FROM call_permissions WHERE owner_id = ?",
                (rs, rowNum) -> (UUID) rs.getObject("allowed_caller_id"),
                currentUser.userId()
        );
        Set<UUID> allowSet = Set.copyOf(explicitAllowed);
        for (UUID peerId : peers) {
            boolean canCall = "EVERYONE".equals(policy) || ("ALLOWLIST".equals(policy) && allowSet.contains(peerId));
            eventPublisher.publishToUsers(
                    List.of(peerId),
                    new RealtimeEvent("CALL_PERMISSION", null, Map.of(
                            "ownerId", currentUser.userId(),
                            "canCall", canCall
                    ))
            );
        }
        return Map.of("policy", policy);
    }

    @Transactional
    public void grantPermission(AuthenticatedUser currentUser, UUID allowedCallerId) {
        if (currentUser.userId().equals(allowedCallerId)) {
            throw new IllegalArgumentException("Cannot grant call permission to yourself");
        }
        User caller = requireSameOrgUser(currentUser, allowedCallerId);
        jdbcTemplate.update(
                """
                INSERT INTO call_permissions (owner_id, allowed_caller_id, granted_at)
                VALUES (?, ?, now())
                ON CONFLICT (owner_id, allowed_caller_id) DO NOTHING
                """,
                currentUser.userId(),
                caller.getId()
        );
        User me = userRepository.findById(currentUser.userId())
                .orElseThrow(() -> new NotFoundException("User not found"));
        boolean canCallNow = !"NOBODY".equals(me.getCallPolicy());
        eventPublisher.publishToUsers(
                List.of(caller.getId()),
                new RealtimeEvent("CALL_PERMISSION", null, Map.of(
                        "ownerId", currentUser.userId(),
                        "ownerName", me.getDisplayName(),
                        "canCall", canCallNow,
                        "granted", true
                ))
        );
    }

    @Transactional
    public void revokePermission(AuthenticatedUser currentUser, UUID allowedCallerId) {
        User caller = requireSameOrgUser(currentUser, allowedCallerId);
        jdbcTemplate.update(
                "DELETE FROM call_permissions WHERE owner_id = ? AND allowed_caller_id = ?",
                currentUser.userId(),
                caller.getId()
        );
        User me = userRepository.findById(currentUser.userId())
                .orElseThrow(() -> new NotFoundException("User not found"));
        boolean canCallNow = "EVERYONE".equals(me.getCallPolicy());
        eventPublisher.publishToUsers(
                List.of(caller.getId()),
                new RealtimeEvent("CALL_PERMISSION", null, Map.of(
                        "ownerId", currentUser.userId(),
                        "canCall", canCallNow,
                        "granted", false
                ))
        );
    }

    @Transactional(readOnly = true)
    public void sendPermissionRequest(AuthenticatedUser currentUser, UUID targetUserId) {
        User target = requireSameOrgUser(currentUser, targetUserId);
        if ("NOBODY".equals(target.getCallPolicy())) {
            throw new ForbiddenException("This member has disabled incoming calls");
        }
        User requester = userRepository.findById(currentUser.userId())
                .orElseThrow(() -> new NotFoundException("User not found"));
        eventPublisher.publishToUsers(
                List.of(target.getId()),
                new RealtimeEvent("CALL_PERMISSION_REQUEST", null, Map.of(
                        "requesterId", requester.getId(),
                        "requesterName", requester.getDisplayName()
                ))
        );
    }

    @Transactional(readOnly = true)
    public CallCheckResult checkCanCall(UUID callerId, UUID calleeId) {
        User callee = userRepository.findById(calleeId).orElse(null);
        if (callee == null) {
            return new CallCheckResult(false, "User not found", false);
        }
        String policy = callee.getCallPolicy() != null ? callee.getCallPolicy() : "ALLOWLIST";
        if ("NOBODY".equals(policy)) {
            return new CallCheckResult(false, "Calls are disabled by this user", false);
        }
        if ("EVERYONE".equals(policy)) {
            return new CallCheckResult(true, null, false);
        }
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM call_permissions WHERE owner_id = ? AND allowed_caller_id = ?",
                Integer.class,
                calleeId,
                callerId
        );
        if (count != null && count > 0) {
            return new CallCheckResult(true, null, false);
        }
        return new CallCheckResult(false, "Call permission required", true);
    }

    private User requireSameOrgUser(AuthenticatedUser currentUser, UUID targetUserId) {
        User target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new NotFoundException("User not found"));
        if (!target.getOrganization().getId().equals(currentUser.organizationId())) {
            throw new ForbiddenException("Access denied");
        }
        return target;
    }

    public record CallCheckResult(boolean allowed, String reason, boolean canRequest) {}
}
