package com.hometogether.auth.service;

import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;

@Service
public class EmailOtpService {

    private static final Logger log = LoggerFactory.getLogger(EmailOtpService.class);

    private final JavaMailSender mailSender;
    private final String mailHost;
    private final String mailUsername;
    private final String mailPassword;
    private final String mailFrom;
    private final boolean smtpAuth;

    public EmailOtpService(
        JavaMailSender mailSender,
        @Value("${spring.mail.host:}") String mailHost,
        @Value("${spring.mail.username:}") String mailUsername,
        @Value("${spring.mail.password:}") String mailPassword,
        @Value("${app.mail.from:no-reply@hometogether.vn}") String mailFrom,
        @Value("${spring.mail.properties.mail.smtp.auth:true}") boolean smtpAuth
    ) {
        this.mailSender = mailSender == null ? null : mailSender;
        this.mailHost = mailHost == null ? "" : mailHost.trim();
        this.mailUsername = mailUsername == null ? "" : mailUsername.trim();
        this.mailPassword = mailPassword == null ? "" : mailPassword.trim();
        this.mailFrom = mailFrom == null ? "no-reply@hometogether.vn" : mailFrom.trim();
        this.smtpAuth = smtpAuth;
    }

    public boolean isConfigured() {
        if (mailSender == null || mailHost.isBlank()) {
            return false;
        }
        return !smtpAuth || (!mailUsername.isBlank() && !mailPassword.isBlank());
    }

    public void sendVerificationOtp(String toEmail, String otp) {
        String subject = "HomeTogether — Mã xác thực tài khoản của bạn";
        String html = buildOtpHtml(
            "Xác thực địa chỉ email",
            "Cảm ơn bạn đã đăng ký HomeTogether. Vui lòng nhập mã OTP 6 chữ số bên dưới để hoàn tất xác thực tài khoản:",
            otp,
            "Mã có hiệu lực trong 15 phút. Nếu bạn không thực hiện yêu cầu này, hãy bỏ qua email này."
        );
        sendHtml(toEmail, subject, html);
    }

    public void sendPasswordResetOtp(String toEmail, String otp) {
        String subject = "HomeTogether — Mã OTP đặt lại mật khẩu";
        String html = buildOtpHtml(
            "Đặt lại mật khẩu",
            "Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản HomeTogether của bạn. Vui lòng nhập mã OTP 6 chữ số bên dưới:",
            otp,
            "Mã có hiệu lực trong 15 phút và không chia sẻ cho bất kỳ ai. Nếu không phải bạn yêu cầu, hãy bỏ qua email này."
        );
        sendHtml(toEmail, subject, html);
    }

    private void sendHtml(String toEmail, String subject, String htmlContent) {
        if (!isConfigured()) {
            log.warn("SMTP is not configured (MAIL_USERNAME / MAIL_PASSWORD missing). Skipping OTP email send.");
            throw new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Chưa cấu hình dịch vụ gửi email OTP trên máy chủ. Vui lòng điền MAIL_USERNAME và MAIL_PASSWORD (App Password) trong file .env rồi khởi động lại Backend."
            );
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, StandardCharsets.UTF_8.name());
            helper.setFrom(mailFrom, "HomeTogether");
            helper.setTo(toEmail);
            helper.setSubject(subject);
            helper.setText(htmlContent, true);
            mailSender.send(message);
        } catch (Exception ex) {
            // Never log plaintext OTP or SMTP password
            log.error("Failed to send OTP email: {}", ex.getMessage());
            throw new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "Không thể gửi email OTP lúc này. Vui lòng kiểm tra lại cấu hình SMTP (MAIL_HOST, MAIL_PORT, MAIL_USERNAME, MAIL_PASSWORD) trong .env."
            );
        }
    }

    private String buildOtpHtml(String heading, String intro, String otp, String note) {
        return """
            <!DOCTYPE html>
            <html lang="vi">
            <head><meta charset="UTF-8" /></head>
            <body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
              <div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:32px;">
                <div style="font-size:18px;font-weight:800;color:#1f5c4e;letter-spacing:-0.02em;">HomeTogether</div>
                <h1 style="margin:20px 0 8px;font-size:22px;font-weight:700;color:#0f172a;">%s</h1>
                <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#475569;">%s</p>
                <div style="text-align:center;background:#eef2ff;border:1px solid #c7d2fe;border-radius:12px;padding:18px 16px;margin-bottom:24px;">
                  <span style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:32px;font-weight:800;letter-spacing:0.35em;color:#4338ca;">%s</span>
                </div>
                <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;">%s</p>
              </div>
            </body>
            </html>
            """.formatted(heading, intro, otp, note);
    }
}
