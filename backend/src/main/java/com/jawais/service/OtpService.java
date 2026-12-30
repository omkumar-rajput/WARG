package com.jawais.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Duration;

/**
 * Stores 6-digit registration OTPs in Redis with a 5-minute TTL (one-time use).
 * In production, plug in SMTP/Resend/Cloudflare Email Sending inside sendAndGetOtp().
 */
@Service
public class OtpService {

    private static final Logger log = LoggerFactory.getLogger(OtpService.class);
    private static final Duration OTP_TTL = Duration.ofMinutes(5);
    private static final SecureRandom RANDOM = new SecureRandom();

    private final StringRedisTemplate redisTemplate;

    public OtpService(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    public String generateAndStore(String email) {
        String normalized = email.trim().toLowerCase();
        String code = String.format("%06d", RANDOM.nextInt(1_000_000));
        redisTemplate.opsForValue().set(otpKey(normalized), code, OTP_TTL);
        log.info("Registration OTP generated for {} (expires in 5m): {}", normalized, code);
        return code;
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

    private String otpKey(String normalizedEmail) {
        return "otp:register:" + normalizedEmail;
    }
}
