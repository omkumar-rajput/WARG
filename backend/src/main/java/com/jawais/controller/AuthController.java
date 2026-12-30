package com.jawais.controller;

import com.jawais.dto.AuthResponse;
import com.jawais.dto.FoundWorkspaceRequest;
import com.jawais.dto.LoginRequest;
import com.jawais.dto.RegisterRequest;
import com.jawais.dto.SendOrgOtpRequest;
import com.jawais.dto.SendOtpRequest;
import com.jawais.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/otp/send")
    public Map<String, Object> sendOtp(@Valid @RequestBody SendOtpRequest request) {
        var result = authService.requestRegistrationOtp(request.organizationSlug(), request.email());
        if ("email".equals(result.delivery())) {
            return Map.of(
                    "message", "Verification code sent to " + request.email(),
                    "delivery", "email",
                    "expiresInSeconds", 300
            );
        }
        return Map.of(
                "message", "Verification code issued (local dev mode)",
                "delivery", "dev",
                "expiresInSeconds", 300,
                "devOtp", result.devOtp()
        );
    }

    @PostMapping("/otp/send-org")
    public Map<String, Object> sendOrgOtp(@Valid @RequestBody SendOrgOtpRequest request) {
        var result = authService.requestOrgCreationOtp(request.organizationSlug(), request.email());
        if ("email".equals(result.delivery())) {
            return Map.of(
                    "message", "Verification code sent to " + request.email(),
                    "delivery", "email",
                    "expiresInSeconds", 300
            );
        }
        return Map.of(
                "message", "Verification code issued (local dev mode)",
                "delivery", "dev",
                "expiresInSeconds", 300,
                "devOtp", result.devOtp()
        );
    }

    @PostMapping("/found-workspace")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse foundWorkspace(@Valid @RequestBody FoundWorkspaceRequest request) {
        return authService.foundWorkspace(request);
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }
}
