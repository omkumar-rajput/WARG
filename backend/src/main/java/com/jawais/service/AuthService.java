package com.jawais.service;

import com.jawais.domain.Organization;
import com.jawais.domain.Role;
import com.jawais.domain.User;
import com.jawais.dto.AuthResponse;
import com.jawais.dto.FoundWorkspaceRequest;
import com.jawais.dto.LoginRequest;
import com.jawais.dto.RegisterRequest;
import com.jawais.dto.ResetPasswordRequest;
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
    private final OtpService otpService;

    public AuthService(
            OrganizationRepository organizationRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            OtpService otpService
    ) {
        this.organizationRepository = organizationRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.otpService = otpService;
    }

    @Transactional(readOnly = true)
    public OtpService.OtpDispatchResult requestOrgCreationOtp(String organizationSlug, String email) {
        String normalizedSlug = organizationSlug.trim().toLowerCase();
        if (organizationRepository.existsBySlug(normalizedSlug)) {
            throw new ConflictException("Workspace ID already exists: " + normalizedSlug);
        }
        String normalizedEmail = email.trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("An account with this email already exists. Each person can hold only one account.");
        }
        return otpService.generateAndSend(normalizedEmail);
    }

    @Transactional
    public AuthResponse foundWorkspace(FoundWorkspaceRequest request) {
        String normalizedSlug = request.organizationSlug().trim().toLowerCase();
        String normalizedEmail = request.email().trim().toLowerCase();

        if (organizationRepository.existsBySlug(normalizedSlug)) {
            throw new ConflictException("Workspace ID already exists: " + normalizedSlug);
        }
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("An account with this email already exists. Each person can hold only one account.");
        }

        // Verify one-time OTP before inserting org + admin atomically in a single transaction
        otpService.verifyAndConsume(normalizedEmail, request.otp());

        Organization org = organizationRepository.save(
                new Organization(request.organizationName().trim(), normalizedSlug)
        );
        String hash = passwordEncoder.encode(request.password());
        User admin = userRepository.save(
                new User(org, request.displayName().trim(), normalizedEmail, hash, Role.ADMIN)
        );

        return toAuthResponse(admin);
    }

    @Transactional(readOnly = true)
    public OtpService.OtpDispatchResult requestRegistrationOtp(String organizationSlug, String email) {
        organizationRepository.findBySlug(organizationSlug)
                .orElseThrow(() -> new NotFoundException("Organization not found: " + organizationSlug));

        String normalizedEmail = email.trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("An account with this email already exists. Please sign in instead.");
        }

        return otpService.generateAndSend(normalizedEmail);
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        Organization org = organizationRepository.findBySlug(request.organizationSlug())
                .orElseThrow(() -> new NotFoundException("Organization not found: " + request.organizationSlug()));

        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("An account with this email already exists. Please sign in instead.");
        }

        // Verify one-time email OTP stored in Redis before creating the account
        otpService.verifyAndConsume(normalizedEmail, request.otp());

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

    @Transactional(readOnly = true)
    public OtpService.OtpDispatchResult requestPasswordResetOtp(String organizationSlug, String email) {
        String normalizedSlug = organizationSlug.trim().toLowerCase();
        Organization org = organizationRepository.findBySlug(normalizedSlug)
                .orElseThrow(() -> new NotFoundException("Workspace not found: " + normalizedSlug));

        String normalizedEmail = email.trim().toLowerCase();
        userRepository.findByOrganizationIdAndEmailIgnoreCase(org.getId(), normalizedEmail)
                .orElseThrow(() -> new NotFoundException("No account found with this email in workspace '" + normalizedSlug + "'."));

        return otpService.generateAndSend(normalizedEmail);
    }

    @Transactional
    public AuthResponse resetPassword(ResetPasswordRequest request) {
        String normalizedSlug = request.organizationSlug().trim().toLowerCase();
        Organization org = organizationRepository.findBySlug(normalizedSlug)
                .orElseThrow(() -> new NotFoundException("Workspace not found: " + normalizedSlug));

        String normalizedEmail = request.email().trim().toLowerCase();
        User user = userRepository.findByOrganizationIdAndEmailIgnoreCase(org.getId(), normalizedEmail)
                .orElseThrow(() -> new NotFoundException("No account found with this email in workspace '" + normalizedSlug + "'."));

        // Verify one-time OTP before replacing the BCrypt password hash
        otpService.verifyAndConsume(normalizedEmail, request.otp());

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        User saved = userRepository.save(user);

        return toAuthResponse(saved);
    }

    private AuthResponse toAuthResponse(User user) {
        String token = jwtService.generateToken(user);
        return new AuthResponse(token, "Bearer", jwtService.getExpirationSeconds(), UserResponse.from(user));
    }
}
