package com.jawais.service;

import com.jawais.domain.Organization;
import com.jawais.domain.Role;
import com.jawais.domain.User;
import com.jawais.dto.AuthResponse;
import com.jawais.dto.LoginRequest;
import com.jawais.dto.RegisterRequest;
import com.jawais.dto.UserResponse;
import com.jawais.exception.ConflictException;
import com.jawais.exception.NotFoundException;
import com.jawais.exception.UnauthorizedException;
import com.jawais.repository.OrganizationRepository;
import com.jawais.repository.UserRepository;
import com.jawais.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final OrganizationRepository organizationRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            OrganizationRepository organizationRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.organizationRepository = organizationRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        Organization org = organizationRepository.findBySlug(request.organizationSlug())
                .orElseThrow(() -> new NotFoundException("Organization not found: " + request.organizationSlug()));

        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByOrganizationIdAndEmailIgnoreCase(org.getId(), normalizedEmail)) {
            throw new ConflictException("Email already registered in this organization");
        }

        // First user in an organization becomes ADMIN automatically; subsequent users start as MEMBER
        Role role = userRepository.findAllByOrganizationIdOrderByCreatedAtAsc(org.getId()).isEmpty()
                ? Role.ADMIN
                : Role.MEMBER;

        String hash = passwordEncoder.encode(request.password());
        User saved = userRepository.save(new User(org, request.displayName().trim(), normalizedEmail, hash, role));

        return toAuthResponse(saved);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        Organization org = organizationRepository.findBySlug(request.organizationSlug())
                .orElseThrow(() -> new UnauthorizedException("Invalid credentials"));

        String normalizedEmail = request.email().trim().toLowerCase();
        User user = userRepository.findByOrganizationIdAndEmailIgnoreCase(org.getId(), normalizedEmail)
                .orElseThrow(() -> new UnauthorizedException("Invalid credentials"));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid credentials");
        }

        return toAuthResponse(user);
    }

    private AuthResponse toAuthResponse(User user) {
        String token = jwtService.generateToken(user);
        return new AuthResponse(token, "Bearer", jwtService.getExpirationSeconds(), UserResponse.from(user));
    }
}
