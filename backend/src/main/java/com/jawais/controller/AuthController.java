package com.jawais.controller;

import com.jawais.dto.AuthResponse;
import com.jawais.dto.LoginRequest;
import com.jawais.dto.RegisterRequest;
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
        String code = authService.requestRegistrationOtp(request.organizationSlug(), request.email());
        return Map.of(
                "message", "Verification code sent to " + request.email(),
                "expiresInSeconds", 300,
                "devOtp", code
        );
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
