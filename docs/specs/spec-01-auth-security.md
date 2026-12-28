# SPEC-01 — M01: Authentication Nâng Cao, Phiên Đăng Nhập & Lịch Sử Truy Cập

- **Phân hệ SRS:** M01 (SRS Mục 5, Mục 23, Mục 28)
- **Trạng thái:** Hoàn thành (`[x]`, đã kiểm chứng unit tests 16/16 + runtime `401` + build Frontend; GeoIP ngoài đang dùng fallback `UNKNOWN`)
- **Ưu tiên:** P0 (Bắt buộc hoàn tất trước khi nối các API cần xác thực)

---

## 1. Mục tiêu & Phạm vi

Hoàn thiện phần bảo mật tài khoản còn lại của M01:
1. Xác thực Bearer JWT Access Token qua `JwtAuthenticationFilter` cho mọi API bảo vệ.
2. Đăng xuất phiên hiện tại (`logout`), đăng xuất tất cả thiết bị khác (`logout-all`), đổi mật khẩu (`change-password`).
3. Xác minh email bằng OTP/Link có giới hạn tần suất (rate limit + cooldown).
4. Liên kết & hủy liên kết tài khoản Google trong Cài đặt bảo mật.
5. Xem & thu hồi danh sách thiết bị đang đăng nhập (`user_sessions`) và xem lịch sử đăng nhập (`login_history`).
6. Phát hiện đăng nhập bất thường (`is_suspicious`) và ghi đồng bộ `audit_logs`.

---

## 2. Bảng Database liên quan

- `users`
- `auth_identities`
- `user_sessions`
- `login_history`
- `email_verification_tokens`
- `audit_logs`

---

## 3. Quy tắc nghiệp vụ & Bảo mật bắt buộc

- **Ranh giới truy cập tuyệt đối:** Chỉ chính chủ tài khoản (`user_id = currentUser.id`) mới được xem `user_sessions` và `login_history` (bao gồm IP, thiết bị, vị trí). `OWNER/ADMIN Family` hay `OWNER/ADMIN Genealogy` **không bao giờ** có quyền xem dữ liệu này của thành viên khác.
- **Chuẩn băm mật khẩu & token:** Mật khẩu bắt buộc băm một chiều bằng **BCrypt (`BCryptPasswordEncoder`, cost factor = 12, salt ngẫu nhiên riêng)** lưu vào `users.password_hash`; tuyệt đối không dùng mã hóa 2 chiều hoặc MD5/SHA-1. Refresh Token, Reset Token và OTP lưu dạng băm **SHA-256** (`token_hash`).
- **Bảo vệ phương thức đăng nhập cuối cùng:** Khi gọi `DELETE /api/auth/google/unlink`, nếu `users.password_hash IS NULL` thì **từ chối (`400 Bad Request`)** và yêu cầu thiết lập mật khẩu trước.
- **Không tự động khóa nhầm:** Thay đổi IP/vị trí thông thường chỉ gắn cờ `is_suspicious = true` và gửi thông báo cảnh báo, không tự động khóa tài khoản.
- **Chính sách vị trí:** Ưu tiên `IP_GEOLOCATION` gần đúng; fallback `UNKNOWN` nếu không xác định được; tuyệt đối không bắt buộc GPS để đăng nhập.
- **Bảo vệ log:** Không bao giờ ghi mật khẩu, access token, refresh token, OTP hoặc Google ID Token dạng rõ vào log hay `audit_logs`.
- **UI Copy:** Không hiển thị chi tiết kỹ thuật (TTL 3 ngày / 7 ngày, tên bảng DB...) ra giao diện người dùng cuối.

---

## 4. API Specification

| Method | Endpoint | Auth | Mô tả |
|---|---|---|---|
| `POST` | `/api/auth/logout` | Bearer | Thu hồi phiên hiện tại (`revoked_at`, `logged_out_at`, `revoked_reason = 'LOGOUT'`) |
| `POST` | `/api/auth/logout-all` | Bearer | Thu hồi toàn bộ phiên đang hoạt động khác của user (tùy chọn `keepCurrentSession`, mặc định `true`) |
| `POST` | `/api/auth/change-password` | Bearer | Kiểm tra mật khẩu cũ (nếu đã có), đổi sang mật khẩu mới BCrypt(12), tùy chọn `revokeOtherSessions` (mặc định `true`) |
| `POST` | `/api/auth/verify-email` | Public / Bearer | Xác thực OTP hoặc token link từ `email_verification_tokens` (tối đa 5 lần sai/token) |
| `POST` | `/api/auth/resend-verification` | Bearer | Gửi lại mã xác minh email có cooldown 60 giây và giới hạn lượt/giờ |
| `POST` | `/api/auth/google/link` | Bearer | Xác minh Google ID Token ở Backend, kiểm tra `(GOOGLE, sub)` chưa gắn user khác rồi tạo `auth_identities` |
| `DELETE` | `/api/auth/google/unlink` | Bearer | Hủy liên kết Google nếu tài khoản đã có `password_hash` |
| `GET` | `/api/users/me/sessions` | Bearer | Danh sách phiên đang hoạt động, gắn cờ `isCurrent: true` cho `sid` hiện tại |
| `DELETE` | `/api/users/me/sessions/{sessionId}` | Bearer | Thu hồi phiên thuộc về chính user (`revoked_reason = 'REMOTE_REVOKE'`) |
| `GET` | `/api/users/me/login-history` | Bearer | Danh sách phân trang (`page`, `size`, lọc `outcome`, `loginMethod`) lịch sử đăng nhập của chính user |

---

## 5. Frontend & Giao diện

- **Route `/verify-email`:** Nhập mã OTP 6 số hoặc tự xử lý `?token=...`, có nút gửi lại mã kèm đếm ngược 60s.
- **Route `/app/security` (Cài đặt bảo mật tài khoản):**
  - Đổi mật khẩu / Thiết lập mật khẩu lần đầu (cho tài khoản Google-only).
  - Trạng thái liên kết Google (nút Liên kết / Hủy liên kết).
  - Danh sách thiết bị đang đăng nhập (tên thiết bị, trình duyệt, hệ điều hành, vị trí gần đúng, thời điểm hoạt động gần nhất, nhãn **"Thiết bị này"**, nút Đăng xuất từng thiết bị và **Đăng xuất tất cả thiết bị khác**).
  - Bảng lịch sử đăng nhập phân trang + modal chi tiết từng lần truy cập.
- Hỗ trợ đầy đủ 4 ngôn ngữ (`vi`, `en`, `ja`, `zh-CN`) và Light/Dark Mode.

---

## 6. Tiêu chí nghiệm thu & Kiểm thử

- [x] Request không có Bearer token hoặc token hết hạn/sai chữ ký trả về `401 Unauthorized`.
- [x] Gọi `logout` xong thu hồi phiên (`LOGOUT`, `logged_out_at`, `revoked_at`).
- [x] User A gọi `DELETE /api/users/me/sessions/{sessionIdCuaUserB}` bị từ chối (`404`, không lộ sự tồn tại).
- [x] Tài khoản Google-only gọi `unlink` khi chưa đặt mật khẩu bị từ chối (`400`).
- [x] Đủ Unit Test cho `JwtTokenService`, `JwtAuthenticationFilter`, `logout`, `change-password`, `google/link`, `google/unlink` và cô lập phiên.
