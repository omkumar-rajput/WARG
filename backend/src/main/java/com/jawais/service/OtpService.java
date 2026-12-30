package com.jawais.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.List;
import java.util.Map;

/**
 * Stores 6-digit registration OTPs in Redis with a 5-minute TTL (one-time use).
 * Delivery priority:
 *  1. Brevo HTTPS Email API (port 443) when BREVO_API_KEY is configured — works on Render free tier.
 *  2. SMTP when MAIL_USERNAME & MAIL_PASSWORD are configured (local dev).
 *  3. Inline devOtp fallback so auth never hangs when mail is unconfigured or blocked.
 */
@Service
public class OtpService {

    private static final Logger log = LoggerFactory.getLogger(OtpService.class);
    private static final Duration OTP_TTL = Duration.ofMinutes(5);
    private static final Duration HTTP_TIMEOUT = Duration.ofSeconds(10);
    private static final URI BREVO_EMAIL_URI = URI.create("https://api.brevo.com/v3/smtp/email");
    private static final SecureRandom RANDOM = new SecureRandom();

    private final StringRedisTemplate redisTemplate;
    private final JavaMailSender mailSender;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String brevoApiKey;
    private final String mailUsername;
    private final String mailFrom;
    private final String mailFromName;

    public OtpService(
            StringRedisTemplate redisTemplate,
            JavaMailSender mailSender,
            ObjectMapper objectMapper,
            @Value("${app.mail.brevo-api-key:}") String brevoApiKey,
            @Value("${spring.mail.username:}") String mailUsername,
            @Value("${app.mail.from:noreply@warg.local}") String mailFrom,
            @Value("${app.mail.from-name:WARG}") String mailFromName
    ) {
        this.redisTemplate = redisTemplate;
        this.mailSender = mailSender;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build();
        this.brevoApiKey = brevoApiKey;
        this.mailUsername = mailUsername;
        this.mailFrom = mailFrom;
        this.mailFromName = mailFromName;
    }

    public OtpDispatchResult generateAndSend(String email) {
        String normalized = email.trim().toLowerCase();
        String code = String.format("%06d", RANDOM.nextInt(1_000_000));
        redisTemplate.opsForValue().set(otpKey(normalized), code, OTP_TTL);

        // 1. HTTPS API via Brevo (port 443 — bypasses Render Free tier outbound SMTP block)
        if (isBrevoConfigured()) {
            if (sendViaBrevo(normalized, code)) {
                return new OtpDispatchResult("email", null);
            }
            return new OtpDispatchResult("dev", code);
        }

        // 2. SMTP fallback (works locally where port 587 is open)
        if (isSmtpConfigured()) {
            try {
                SimpleMailMessage message = new SimpleMailMessage();
                message.setFrom(mailFrom);
                message.setTo(normalized);
                message.setSubject("WARG — Your verification code is " + code);
                message.setText(buildPlainTextBody(code));
                mailSender.send(message);
                log.info("Verification OTP email sent via SMTP to {}", normalized);
                return new OtpDispatchResult("email", null);
            } catch (Exception ex) {
                // Cloud free tiers (e.g. Render free) block outbound SMTP port 587 — fail fast instead of hanging
                log.warn("SMTP delivery failed for {} ({}). Falling back to inline OTP.", normalized, ex.getMessage());
                return new OtpDispatchResult("dev", code);
            }
        }

        log.info("No mail provider configured. Local dev OTP for {} (expires in 5m): {}", normalized, code);
        return new OtpDispatchResult("dev", code);
    }

    private boolean sendViaBrevo(String toEmail, String code) {
        try {
            Map<String, Object> payload = Map.of(
                    "sender", Map.of("name", mailFromName, "email", mailFrom),
                    "to", List.of(Map.of("email", toEmail)),
                    "subject", "WARG — Your verification code is " + code,
                    "textContent", buildPlainTextBody(code),
                    "htmlContent", buildHtmlBody(code)
            );
            String json = objectMapper.writeValueAsString(payload);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(BREVO_EMAIL_URI)
                    .timeout(HTTP_TIMEOUT)
                    .header("accept", "application/json")
                    .header("content-type", "application/json")
                    .header("api-key", brevoApiKey.trim())
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                log.info("Verification OTP email sent via Brevo HTTPS API to {}", toEmail);
                return true;
            }
            log.warn("Brevo API returned HTTP {} for {}: {}. Falling back to inline OTP.",
                    response.statusCode(), toEmail, response.body());
            return false;
        } catch (Exception ex) {
            log.warn("Brevo HTTPS delivery failed for {} ({}). Falling back to inline OTP.", toEmail, ex.getMessage());
            return false;
        }
    }

    private String buildPlainTextBody(String code) {
        return "Your WARG verification code is:\n\n"
                + "    " + code + "\n\n"
                + "This code expires in 5 minutes. Never share it with anyone.\n\n"
                + "If you didn't request this code, you can safely ignore this email.";
    }

    private String buildHtmlBody(String code) {
        return """
                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 460px; margin: 0 auto; padding: 28px; background: #0e0f12; color: #f3f1ea; border-radius: 12px; border: 1px solid #2b261b;">
                  <div style="font-size: 13px; letter-spacing: 0.22em; color: #d4b46c; font-weight: 700; margin-bottom: 12px;">WARG</div>
                  <h2 style="margin: 0 0 10px; font-size: 20px; font-weight: 600; color: #ffffff;">Your verification code</h2>
                  <p style="margin: 0 0 20px; font-size: 14px; color: #a7a9b4; line-height: 1.5;">
                    Enter the code below to verify your email address. It expires in <strong>5 minutes</strong>.
                  </p>
                  <div style="font-size: 32px; font-weight: 700; letter-spacing: 0.28em; text-align: center; padding: 16px; background: #181920; color: #e6c980; border-radius: 8px; border: 1px solid #3c3320;">
                    %s
                  </div>
                  <p style="margin: 20px 0 0; font-size: 12px; color: #707380;">
                    Never share this code with anyone. If you didn't request it, you can safely ignore this email.
                  </p>
                </div>
                """.formatted(code);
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

    private boolean isBrevoConfigured() {
        return brevoApiKey != null && !brevoApiKey.isBlank();
    }

    private boolean isSmtpConfigured() {
        return mailUsername != null && !mailUsername.isBlank();
    }

    private String otpKey(String normalizedEmail) {
        return "otp:register:" + normalizedEmail;
    }

    public record OtpDispatchResult(String delivery, String devOtp) {}
}
