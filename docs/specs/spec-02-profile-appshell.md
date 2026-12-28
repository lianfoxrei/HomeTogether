# SPEC-02 — M02: User Profile & App Shell Sau Đăng Nhập

- **Phân hệ SRS:** M02 (SRS Mục 5, Mục 15, Mục 28)
- **Trạng thái:** Hoàn thành (`[x]`, đã kiểm chứng unit tests 4/4 + build Frontend)
- **Phụ thuộc:** SPEC-01 (`JwtAuthenticationFilter` + `CurrentUser`)
- **Ưu tiên:** P0

---

## 1. Mục tiêu & Phạm vi

1. Xây dựng API đọc và cập nhật hồ sơ cá nhân (`users`).
2. Tự động tái đánh giá quyền Gia phả theo độ tuổi (`EDITOR` >= 18, `VIEWER` < 18) ngay khi `date_of_birth` thay đổi.
3. Xây dựng khung ứng dụng chính sau đăng nhập (`AppShellPage`) với sidebar điều hướng, chuyển nhanh Family, Dashboard tổng quan và trang Hồ sơ cá nhân.

---

## 2. Bảng Database liên quan

- `users`
- `auth_identities`
- `genealogy_family_members` (khi tái đánh giá quyền theo `date_of_birth`)
- `audit_logs`

---

## 3. Quy tắc nghiệp vụ bắt buộc

- Một tài khoản `User` **không đồng nhất** với một bản ghi người trong cây Gia phả (`genealogy_persons`).
- Khi người dùng cập nhật `date_of_birth`:
  - Tính tuổi theo ngày hiện tại (UTC).
  - Nếu tuổi đạt >= 18 và đang là thành viên thuộc Family liên kết chủ động với Gia phả ở mức `VIEWER` → nâng quyền thành `EDITOR`.
  - Nếu tuổi < 18 → hạ về `VIEWER` (chỉ đọc), không cho phép giữ quyền `EDITOR`.
- Không trả về `password_hash` hay thông tin nội bộ trong mọi DTO phản hồi.

---

## 4. API Specification

| Method | Endpoint | Auth | Mô tả |
|---|---|---|---|
| `GET` | `/api/users/me` | Bearer | Trả về `UserProfileResponse` (id, email, username, usernameChangedAt, fullName, avatarUrl, phone, dateOfBirth, gender, emailVerified, hasPassword, linkedProviders) |
| `PATCH` | `/api/users/me` | Bearer | Cập nhật `fullName`, `username` (lowercase, unique, tối đa 1 lần/30 ngày), `phone`, `dateOfBirth`, `gender`, `avatarUrl`; kích hoạt tái đánh giá quyền độ tuổi nếu `dateOfBirth` thay đổi |
| `GET` | `/api/users/lookup?username=...` | Bearer | Tra cứu **khớp chính xác** theo `@username` (không duyệt danh sách), chỉ trả về `id`, `fullName`, `username`, `avatarUrl` |
| `GET` | `/api/dashboard/summary` | Bearer | Trả về tổng quan nhẹ cho Dashboard (số Family tham gia, thu chi tháng hiện tại, 3 sự kiện sắp tới, 3 việc cần làm, ký ức gần đây) |

---

## 5. Frontend & Giao diện

- **Route Guard (`AuthContext` + `ProtectedRoute` + `GuestOnlyRoute`):** Xác thực phiên thật qua `GET /api/users/me` (tự động refresh token khi hết hạn) trước khi render; chưa đăng nhập truy cập `/app/*` tự chuyển về `/login` (lưu `state.from` an toàn); đã đăng nhập truy cập `/login`, `/register`, `/forgot-password`, `/reset-password` tự chuyển về `/app`. Hiển thị `LoadingScreen` Liquid Glass dạng `indeterminate` trong lúc kiểm tra để không chớp giao diện.
- **App Shell (`/app/*`) — Chuẩn Liquid Glass tinh gọn (theo `AGENTS.md` mục 11):**
  - Nền có chiều sâu nhẹ (gradient mềm / ánh sáng khuếch tán tinh tế), không gây rối mắt khi đọc bảng số liệu.
  - Sidebar, Topbar, Card thống kê, Modal/Drawer và Dropdown dùng kính mờ (`backdrop-filter: blur`), viền sáng mảnh `1px`, bóng chiều sâu nhiều lớp và độ tương phản chữ cao (token kính riêng cho Light & Dark Mode).
  - Sidebar gọn gàng: Tổng quan (`/app`), Gia đình (`/app/families`), Tài chính (`/app/finance`), Lịch (`/app/calendar`), Công việc (`/app/tasks`), Ký ức (`/app/memories`), Cây gia phả (`/app/genealogy`), Hồ sơ (`/app/profile`), Bảo mật (`/app/security`).
  - Top bar giữ `LanguageSwitcher`, `ThemeSwitcher`, chuông thông báo và menu người dùng (Đăng xuất).
  - Hỗ trợ toast thông báo góc màn hình gọn gàng, trạng thái loading/empty state chỉn chu và responsive tốt.
- **Dashboard (`/app`):** Hiển thị trạng thái rỗng thân thiện nếu người dùng chưa tham gia Family nào (kèm nút "Tạo gia đình mới" hoặc "Xem lời mời").
- **Hồ sơ cá nhân (`/app/profile`):** Form cập nhật họ tên, ngày sinh, giới tính, số điện thoại, đồng bộ 4 ngôn ngữ và Light/Dark Mode.

---

## 6. Tiêu chí nghiệm thu & Kiểm thử

- [x] Người dùng chưa đăng nhập truy cập `/app` tự động chuyển về `/login` (`ProtectedRoute`).
- [x] Cập nhật hồ sơ qua `PATCH /api/users/me` và hiển thị ngay trên giao diện (`/app/profile`).
- [x] Kiểm thử tự động xác nhận thay đổi `date_of_birth` (17 tuổi ↔ 18 tuổi) cập nhật đúng vai trò `VIEWER` ↔ `EDITOR` trên `genealogy_family_members` (giữ nguyên `ADMIN`).
