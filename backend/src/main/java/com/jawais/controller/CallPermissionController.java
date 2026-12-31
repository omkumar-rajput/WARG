package com.jawais.controller;

import com.jawais.security.AuthenticatedUser;
import com.jawais.service.CallPermissionService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/call-permissions")
public class CallPermissionController {

    private final CallPermissionService callPermissionService;

    public CallPermissionController(CallPermissionService callPermissionService) {
        this.callPermissionService = callPermissionService;
    }

    @GetMapping
    public Map<String, Object> getMySettings(@AuthenticationPrincipal AuthenticatedUser currentUser) {
        return callPermissionService.getMySettings(currentUser);
    }

    @PutMapping("/policy")
    public Map<String, Object> updatePolicy(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @RequestBody Map<String, String> body
    ) {
        return callPermissionService.updatePolicy(currentUser, body.get("policy"));
    }

    @PostMapping("/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void grant(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID userId
    ) {
        callPermissionService.grantPermission(currentUser, userId);
    }

    @DeleteMapping("/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revoke(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID userId
    ) {
        callPermissionService.revokePermission(currentUser, userId);
    }

    @PostMapping("/{userId}/request")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void request(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID userId
    ) {
        callPermissionService.sendPermissionRequest(currentUser, userId);
    }
}
