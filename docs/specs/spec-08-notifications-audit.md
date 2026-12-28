# SPEC-08 — M11 & M12: Notifications (Thông Báo) & Audit Log (Nhật Ký Hệ Thống)

- **Phân hệ SRS:** M11, M12 (SRS Mục 26, Mục 37)
- **Trạng thái:** Chưa làm
- **Phụ thuộc:** SPEC-01, SPEC-03, SPEC-07
- **Ưu tiên:** P2 (Nên tích hợp sớm AuditService ngay từ SPEC-01 để các module khác gọi chung)

---

## 1. Mục tiêu & Phạm vi

1. **Notifications (M11):** Thông báo trong ứng dụng cho các sự kiện quan trọng: lời mời Family, yêu cầu liên kết Gia phả, mở/đóng biểu quyết, đăng nhập bất thường, nhắc lịch & công việc sắp đến hạn.
2. **Audit Log (M12):** Ghi nhận bất biến mọi hành động quản trị & bảo mật quan trọng (actor, scope, target, before/after, outcome, timestamp UTC).

---

## 2. Bảng Database liên quan

- `notifications`
- `audit_logs`

---

## 3. Quy tắc nghiệp vụ bắt buộc (theo `AGENTS.md` mục 6 & SRS Mục 26)

- **Phân biệt rõ `login_history` và `audit_logs`:**
  - `login_history`: phục vụ chính chủ tài khoản xem lịch sử đăng nhập của mình.
  - `audit_logs`: nhật ký kiểm toán hệ thống & quản trị (đăng nhập/đăng xuất/thu hồi phiên/đổi mật khẩu/liên kết Google, đổi vai trò Family, chuyển OWNER, duyệt liên kết Gia phả, mở/chốt biểu quyết, gộp hồ sơ, xóa/khôi phục thùng rác).
- **Không xóa dây chuyền (no cascade delete)** và không cho phép sửa/xóa bản ghi `audit_logs` qua API.
- **Validate thực thể đa hình ở tầng service:** `target_type` + `target_id` không dùng polymorphic FK ở MySQL; ứng dụng tự kiểm tra hợp lệ.
- **An toàn dữ liệu:** Tuyệt đối không lưu mật khẩu, access token, refresh token, OTP hoặc Google ID Token trong `audit_logs.before_data` / `after_data`.

---

## 4. API Specification

| Method | Endpoint | Auth / Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/api/notifications` | Bearer (chính chủ) | Danh sách thông báo phân trang (`unreadOnly`, `page`, `size`) + tổng số chưa đọc |
| `PATCH` | `/api/notifications/{id}/read` | Bearer (chính chủ) | Đánh dấu 1 thông báo đã đọc |
| `POST` | `/api/notifications/read-all` | Bearer (chính chủ) | Đánh dấu tất cả thông báo đã đọc |
| `GET` | `/api/families/{familyId}/audit-logs` | `OWNER` / `ADMIN` Family | Nhật ký thao tác trong phạm vi Family đó (không lộ dữ liệu bảo mật cá nhân) |
| `GET` | `/api/genealogies/{genealogyId}/audit-logs` | `OWNER` / `ADMIN` Genealogy | Nhật ký quản trị & biểu quyết trong phạm vi Gia phả đó |

---

## 5. Frontend & Giao diện

- **Chuông thông báo trên App Shell:** Hiển thị badge số chưa đọc, dropdown xem nhanh + nút "Đánh dấu tất cả đã đọc", bấm vào thông báo điều hướng thẳng tới đối tượng liên quan (lời mời, biểu quyết, thiết bị đáng ngờ...).
- **Tab Nhật ký hoạt động** trong trang Quản trị Family và Quản trị Gia phả.

---

## 6. Tiêu chí nghiệm thu & Kiểm thử

- [ ] User A không thể đọc hoặc đánh dấu đã đọc thông báo của User B (`403` / `404`).
- [ ] Các thao tác nhạy cảm (đổi mật khẩu, thu hồi phiên, đổi vai trò Family, chuyển OWNER, mở biểu quyết) đều tạo bản ghi `audit_logs` đầy đủ và không chứa dữ liệu nhạy cảm.
- [ ] Xóa mềm Family / Person không làm mất các bản ghi `audit_logs` liên quan.
