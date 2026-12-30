package com.jawais.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Duration;

/**
 * Stores 6-digit registration OTPs in Redis with a 5-minute TTL (one-time use).
 * Sends real emails via SMTP when MAIL_USERNAME & MAIL_PASSWORD are configured;
 * otherwise falls back cleanly to devOtp mode for local testing.
 */
@Service
public class OtpService {

    private static final Logger log = LoggerFactory.getLogger(OtpService.class);
    private static final Duration OTP_TTL = Duration.ofMinutes(5);
    private static final SecureRandom RANDOM = new SecureRandom();

    private final StringRedisTemplate redisTemplate;
    private final JavaMailSender mailSender;
    private final String mailUsername;
    private final String mailFrom;

    public OtpService(
            StringRedisTemplate redisTemplate,
            JavaMailSender mailSender,
            @Value("${spring.mail.username:}") String mailUsername,
            @Value("${app.mail.from:noreply@warg.local}") String mailFrom
    ) {
        this.redisTemplate = redisTemplate;
        this.mailSender = mailSender;
        this.mailUsername = mailUsername;
        this.mailFrom = mailFrom;
    }

    public OtpDispatchResult generateAndSend(String email) {
        String normalized = email.trim().toLowerCase();
        String code = String.format("%06d", RANDOM.nextInt(1_000_000));
        redisTemplate.opsForValue().set(otpKey(normalized), code, OTP_TTL);

        if (isSmtpConfigured()) {
            try {
                SimpleMailMessage message = new SimpleMailMessage();
                message.setFrom(mailFrom);
                message.setTo(normalized);
                message.setSubject("WARG — Your verification code is " + code);
                message.setText(
                        "Your WARG verification code is:\n\n"
                                + "    " + code + "\n\n"
                                + "This code expires in 5 minutes. Never share it with anyone.\n\n"
                                + "If you didn't request this code, you can safely ignore this email."
                );
                mailSender.send(message);
                log.info("Verification OTP email sent to {}", normalized);
                return new OtpDispatchResult("email", null);
            } catch (Exception ex) {
                // Cloud free tiers (e.g. Render free) block outbound SMTP port 587 — fail fast instead of hanging
                log.warn("SMTP delivery failed for {} ({}). Falling back to inline OTP.", normalized, ex.getMessage());
                return new OtpDispatchResult("dev", code);
            }
        }

        log.info("SMTP not configured. Local dev OTP for {} (expires in 5m): {}", normalized, code);
        return new OtpDispatchResult("dev", code);
    }

    public void verifyAndConsume(String email, String code) {
        String normalized = email.trim().toLowerCase();
        String key = otpKey(normalized);
        String stored = redisTemplate.opsForValue().get(key);

        if (stored == null) {
            throw new IllegalArgumentException("Verification code expired or not found. Please request a new OTP.");
        }
        if (!stored.equals(code.trim())) {
            throw new IllegalArgumentException("Invalid verification code. Please check and try again.");
        }
        // One-time use: remove immediately so the code cannot be replayed
        redisTemplate.delete(key);
    }

    private boolean isSmtpConfigured() {
        return mailUsername != null && !mailUsername.isBlank();
    }

    private String otpKey(String normalizedEmail) {
        return "otp:register:" + normalizedEmail;
    }

    public record OtpDispatchResult(String delivery, String devOtp) {}
}
