package com.jawais.controller;

import com.jawais.dto.UserResponse;
import com.jawais.exception.NotFoundException;
import com.jawais.repository.UserRepository;
import com.jawais.security.AuthenticatedUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserRepository userRepository;

    public UserController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @GetMapping("/me")
    public UserResponse me(@AuthenticationPrincipal AuthenticatedUser currentUser) {
        var user = userRepository.findById(currentUser.userId())
                .orElseThrow(() -> new NotFoundException("User not found"));
        return UserResponse.from(user);
    }

    // Strictly scoped to the authenticated user's organization (multi-tenant isolation)
    @GetMapping
    public List<UserResponse> listOrganizationMembers(@AuthenticationPrincipal AuthenticatedUser currentUser) {
        return userRepository.findAllByOrganizationIdOrderByCreatedAtAsc(currentUser.organizationId())
                .stream()
                .map(UserResponse::from)
                .toList();
    }
}
