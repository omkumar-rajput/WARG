package com.jawais.controller;

import com.jawais.domain.Role;
import com.jawais.dto.ConversationResponse;
import com.jawais.dto.UserResponse;
import com.jawais.security.AuthenticatedUser;
import com.jawais.service.AdminService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/workspace")
    public Map<String, Object> workspace(@AuthenticationPrincipal AuthenticatedUser currentUser) {
        return adminService.getWorkspaceOverview(currentUser);
    }

    @PostMapping("/workspace/rotate-invite")
    public Map<String, Object> rotateInvite(@AuthenticationPrincipal AuthenticatedUser currentUser) {
        return adminService.rotateInviteCode(currentUser);
    }

    @PatchMapping("/users/{userId}/role")
    public UserResponse updateRole(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID userId,
            @RequestBody Map<String, String> body
    ) {
        Role role = Role.valueOf(body.getOrDefault("role", "MEMBER").toUpperCase());
        return adminService.updateUserRole(currentUser, userId, role);
    }

    @DeleteMapping("/users/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeMember(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID userId
    ) {
        adminService.removeMember(currentUser, userId);
    }

    @PostMapping("/conversations/{conversationId}/announcement")
    public ConversationResponse toggleAnnouncement(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID conversationId,
            @RequestBody Map<String, Boolean> body
    ) {
        boolean readOnly = Boolean.TRUE.equals(body.get("readOnly"));
        return adminService.toggleReadOnly(currentUser, conversationId, readOnly);
    }
}
