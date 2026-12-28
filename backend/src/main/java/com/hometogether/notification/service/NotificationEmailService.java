package com.hometogether.notification.service;

import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

@Service
public class NotificationEmailService {

    private static final Logger log = LoggerFactory.getLogger(NotificationEmailService.class);
    private static final DateTimeFormatter ICS_UTC = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'").withZone(ZoneOffset.UTC);

    public record DigestCalendarItem(
        String badge,
        String title,
        String description,
        Instant startAt,
        Instant endAt,
        String location
    ) {}

    private final JavaMailSender mailSender;
    private final String mailHost;
    private final String mailUsername;
    private final String mailPassword;
    private final String mailFrom;
    private final boolean smtpAuth;
    private final String frontendUrl;

    public NotificationEmailService(
        @Autowired(required = false) JavaMailSender mailSender,
        @Value("${spring.mail.host:}") String mailHost,
        @Value("${spring.mail.username:}") String mailUsername,
        @Value("${spring.mail.password:}") String mailPassword,
        @Value("${app.mail.from:no-reply@hometogether.vn}") String mailFrom,
        @Value("${spring.mail.properties.mail.smtp.auth:true}") boolean smtpAuth,
        @Value("${app.frontend-url:http://localhost:5173}") String frontendUrl
    ) {
        this.mailSender = mailSender;
        this.mailHost = mailHost == null ? "" : mailHost.trim();
        this.mailUsername = mailUsername == null ? "" : mailUsername.trim();
        this.mailPassword = mailPassword == null ? "" : mailPassword.trim();
        this.mailFrom = mailFrom == null ? "no-reply@hometogether.vn" : mailFrom.trim();
        this.smtpAuth = smtpAuth;
        this.frontendUrl = (frontendUrl == null || frontendUrl.isBlank()) ? "http://localhost:5173" : frontendUrl.replaceAll("/+$", "");
    }

    public boolean isConfigured() {
        if (mailSender == null || mailHost.isBlank()) {
            return false;
        }
        return !smtpAuth || (!mailUsername.isBlank() && !mailPassword.isBlank());
    }

    @Async
    public void sendFamilyInvitationEmail(String toEmail, String familyName, String inviterName, String inviteToken) {
        String link = frontendUrl + "/app/families?inviteToken=" + urlEncode(inviteToken);
        String subject = "HomeTogether — Lời mời tham gia gia đình " + familyName;
        String body = """
            <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">
              <strong>%s</strong> vừa mời bạn tham gia gia đình <strong>%s</strong> trên HomeTogether.
            </p>
            <p style="margin:0 0 20px;">
              <a href="%s" style="display:inline-block;padding:12px 20px;background:#1f5c4e;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:700;font-size:14px;">
                Chấp nhận lời mời
              </a>
            </p>
            <p style="margin:0;font-size:12px;color:#64748b;">Liên kết có hiệu lực trong 7 ngày. Nếu bạn chưa có tài khoản, hãy đăng ký bằng chính email này để tham gia ngay.</p>
            """.formatted(esc(inviterName), esc(familyName), esc(link));
        sendHtml(toEmail, subject, wrapLayout("Lời mời tham gia gia đình", body), null, null);
    }

    @Async
    public void sendJoinRequestApprovalEmail(String toEmail, String familyName, String requesterName) {
        String link = frontendUrl + "/app/families";
        String subject = "HomeTogether — Yêu cầu tham gia gia đình " + familyName;
        String body = """
            <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">
              <strong>%s</strong> vừa gửi yêu cầu tham gia gia đình <strong>%s</strong> qua liên kết mời và đang chờ bạn duyệt.
            </p>
            <p style="margin:0 0 16px;">
              <a href="%s" style="display:inline-block;padding:12px 20px;background:#1f5c4e;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:700;font-size:14px;">
                Xem & duyệt yêu cầu
              </a>
            </p>
            """.formatted(esc(requesterName), esc(familyName), esc(link));
        sendHtml(toEmail, subject, wrapLayout("Yêu cầu duyệt thành viên mới", body), null, null);
    }

    @Async
    public void sendSecurityAlertEmail(String toEmail, String title, String detail) {
        String link = frontendUrl + "/app/security";
        String subject = "HomeTogether — Cảnh báo bảo mật: " + title;
        String body = """
            <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">%s</p>
            <p style="margin:0 0 16px;">
              <a href="%s" style="display:inline-block;padding:11px 18px;background:#b91c1c;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:700;font-size:13px;">
                Kiểm tra bảo mật tài khoản
              </a>
            </p>
            <p style="margin:0;font-size:12px;color:#64748b;">Nếu đây không phải là thao tác của bạn, hãy đổi mật khẩu và đăng xuất các thiết bị lạ ngay lập tức.</p>
            """.formatted(esc(detail), esc(link));
        sendHtml(toEmail, subject, wrapLayout(title, body), null, null);
    }

    @Async
    public void sendBudgetExceededEmail(String toEmail, String familyName, String categoryName, String spentText, String limitText) {
        String link = frontendUrl + "/app/finance/budgets";
        String subject = "HomeTogether — Cảnh báo vượt ngân sách (" + categoryName + ")";
        String body = """
            <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">
              Ngân sách <strong>%s</strong> của gia đình <strong>%s</strong> đã vượt hạn mức 100%%.
            </p>
            <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:12px;padding:14px 16px;margin-bottom:18px;font-size:13px;color:#991b1b;">
              Đã chi: <strong>%s</strong> / Hạn mức: <strong>%s</strong>
            </div>
            <p style="margin:0 0 14px;">
              <a href="%s" style="display:inline-block;padding:11px 18px;background:#1f5c4e;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:700;font-size:13px;">
                Mở trang Ngân sách
              </a>
            </p>
            <p style="margin:0;font-size:12px;color:#64748b;">Bạn có thể tắt email cảnh báo vượt ngân sách trong mục Cài đặt bảo mật.</p>
            """.formatted(esc(categoryName), esc(familyName), esc(spentText), esc(limitText), esc(link));
        sendHtml(toEmail, subject, wrapLayout("Cảnh báo vượt hạn mức ngân sách", body), null, null);
    }

    @Async
    public void sendScheduleDigestEmail(String toEmail, String recipientName, List<DigestCalendarItem> items) {
        if (items == null || items.isEmpty()) return;
        String subject = items.size() == 1
            ? "HomeTogether — Nhắc lịch: " + items.get(0).title()
            : "HomeTogether — Tổng hợp " + items.size() + " nhắc lịch hôm nay";

        StringBuilder cards = new StringBuilder();
        cards.append("<p style=\"margin:0 0 16px;font-size:14px;color:#334155;\">Chào <strong>")
            .append(esc(recipientName))
            .append("</strong>, đây là các lịch trình và nhắc nhở quan trọng dành cho bạn hôm nay:</p>");

        for (DigestCalendarItem item : items) {
            String gcalUrl = buildGoogleCalendarUrl(item);
            cards.append("""
                <div style="border:1px solid #e2e8f0;border-radius:12px;padding:14px 16px;margin-bottom:12px;background:#f8fafc;">
                  <div style="font-size:11px;font-weight:700;color:#1f5c4e;text-transform:uppercase;letter-spacing:0.04em;margin-bottom:4px;">%s</div>
                  <div style="font-size:15px;font-weight:700;color:#0f172a;margin-bottom:4px;">%s</div>
                  <div style="font-size:13px;line-height:1.5;color:#475569;margin-bottom:10px;">%s</div>
                  <a href="%s" style="display:inline-block;padding:7px 12px;background:#ffffff;border:1px solid #cbd5e1;color:#1f5c4e;text-decoration:none;border-radius:8px;font-weight:600;font-size:12px;">
                    + Thêm vào Google Calendar
                  </a>
                </div>
                """.formatted(esc(item.badge()), esc(item.title()), esc(item.description()), esc(gcalUrl)));
        }

        cards.append("""
            <p style="margin:14px 0 0;font-size:12px;color:#64748b;">
              File <strong>hometogether-reminders.ics</strong> được đính kèm bên dưới để bạn thêm nhanh toàn bộ lịch vào điện thoại.
              Bạn có thể bật/tắt email nhắc lịch trong phần <a href="%s/app/security" style="color:#1f5c4e;">Cài đặt bảo mật</a>.
            </p>
            """.formatted(esc(frontendUrl)));

        String icsContent = buildIcsCalendar(items);
        sendHtml(
            toEmail,
            subject,
            wrapLayout("Nhắc lịch trình HomeTogether", cards.toString()),
            "hometogether-reminders.ics",
            icsContent
        );
    }

    public String buildIcsCalendar(List<DigestCalendarItem> items) {
        StringBuilder sb = new StringBuilder();
        sb.append("BEGIN:VCALENDAR\r\n");
        sb.append("VERSION:2.0\r\n");
        sb.append("PRODID:-//HomeTogether//Family Reminders//VI\r\n");
        sb.append("CALSCALE:GREGORIAN\r\n");
        sb.append("METHOD:PUBLISH\r\n");
        String dtStamp = ICS_UTC.format(Instant.now());
        for (DigestCalendarItem item : items) {
            Instant start = item.startAt() != null ? item.startAt() : Instant.now();
            Instant end = (item.endAt() != null && item.endAt().isAfter(start)) ? item.endAt() : start.plusSeconds(3600);
            sb.append("BEGIN:VEVENT\r\n");
            sb.append("UID:").append(UUID.randomUUID()).append("@hometogether.vn\r\n");
            sb.append("DTSTAMP:").append(dtStamp).append("\r\n");
            sb.append("DTSTART:").append(ICS_UTC.format(start)).append("\r\n");
            sb.append("DTEND:").append(ICS_UTC.format(end)).append("\r\n");
            sb.append("SUMMARY:").append(icsEsc(item.title())).append("\r\n");
            if (item.description() != null && !item.description().isBlank()) {
                sb.append("DESCRIPTION:").append(icsEsc(item.description())).append("\r\n");
            }
            if (item.location() != null && !item.location().isBlank()) {
                sb.append("LOCATION:").append(icsEsc(item.location())).append("\r\n");
            }
            sb.append("END:VEVENT\r\n");
        }
        sb.append("END:VCALENDAR\r\n");
        return sb.toString();
    }

    public String buildGoogleCalendarUrl(DigestCalendarItem item) {
        Instant start = item.startAt() != null ? item.startAt() : Instant.now();
        Instant end = (item.endAt() != null && item.endAt().isAfter(start)) ? item.endAt() : start.plusSeconds(3600);
        String dates = ICS_UTC.format(start) + "/" + ICS_UTC.format(end);
        StringBuilder url = new StringBuilder("https://calendar.google.com/calendar/render?action=TEMPLATE");
        url.append("&text=").append(urlEncode(item.title()));
        url.append("&dates=").append(urlEncode(dates));
        if (item.description() != null && !item.description().isBlank()) {
            url.append("&details=").append(urlEncode(item.description()));
        }
        if (item.location() != null && !item.location().isBlank()) {
            url.append("&location=").append(urlEncode(item.location()));
        }
        return url.toString();
    }

    private void sendHtml(String toEmail, String subject, String htmlContent, String icsFileName, String icsContent) {
        if (toEmail == null || toEmail.isBlank()) return;
        if (!isConfigured()) {
            log.info("SMTP not configured; skipping notification email to {} [{}]", toEmail, subject);
            return;
        }
        try {
            boolean multipart = icsFileName != null && icsContent != null;
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, multipart, StandardCharsets.UTF_8.name());
            helper.setFrom(mailFrom, "HomeTogether");
            helper.setTo(toEmail);
            helper.setSubject(subject);
            helper.setText(htmlContent, true);
            if (multipart) {
                helper.addAttachment(
                    icsFileName,
                    new ByteArrayResource(icsContent.getBytes(StandardCharsets.UTF_8)),
                    "text/calendar; charset=UTF-8"
                );
            }
            mailSender.send(message);
        } catch (Exception ex) {
            log.warn("Failed to send notification email [{}]: {}", subject, ex.getMessage());
        }
    }

    private String wrapLayout(String heading, String innerHtml) {
        return """
            <!DOCTYPE html>
            <html lang="vi">
            <head><meta charset="UTF-8" /></head>
            <body style="margin:0;padding:24px;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
              <div style="max-width:540px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:28px;">
                <div style="font-size:17px;font-weight:800;color:#1f5c4e;letter-spacing:-0.02em;">HomeTogether</div>
                <h1 style="margin:16px 0 12px;font-size:20px;font-weight:700;color:#0f172a;">%s</h1>
                %s
              </div>
            </body>
            </html>
            """.formatted(esc(heading), innerHtml);
    }

    private static String esc(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
    }

    private static String icsEsc(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\").replace(",", "\\,").replace(";", "\\;").replace("\r\n", "\\n").replace("\n", "\\n");
    }

    private static String urlEncode(String s) {
        return URLEncoder.encode(s == null ? "" : s, StandardCharsets.UTF_8);
    }
}
