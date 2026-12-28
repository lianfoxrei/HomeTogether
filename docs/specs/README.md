# HomeTogether — Thư Mục Spec Công Việc (`docs/specs/`)

Bộ tài liệu đặc tả kỹ thuật chi tiết cho từng công việc triển khai dựa trên [docs/SRS.md](../SRS.md), [docs/tasks.md](../tasks.md) và [AGENTS.md](../../AGENTS.md).

---

## Thứ tự triển khai khuyến nghị

| Mã Spec | Phân hệ SRS | Nội dung chính | Ưu tiên | Trạng thái |
|---|---|---|---|---|
| [SPEC-01](spec-01-auth-security.md) | M01 | JWT Filter, Logout/Logout-All, Đổi mật khẩu, Xác minh email, Quản lý phiên & lịch sử đăng nhập, IP Geolocation, Liên kết/Hủy Google | P0 | Hoàn thành (`[x]`) |
| [SPEC-02](spec-02-profile-appshell.md) | M02 | Hồ sơ cá nhân, tái đánh giá quyền độ tuổi theo `date_of_birth`, App Shell & Dashboard sau đăng nhập | P0 | Hoàn thành (`[x]`) |
| [SPEC-03](spec-03-family-management.md) | M03 | Tạo/quản lý Family, lời mời 3 phương thức (Email/`@username`/Link & QR), vai trò `OWNER/ADMIN/MEMBER/VIEWER` (tối đa 1 `OWNER` + 1 `ADMIN`), chuyển OWNER/ADMIN, rời/giải tán Family | P0 | Hoàn thành (`[x]`) |
| [SPEC-04](spec-04-family-finance.md) | M04 | Thu chi `decimal(15,2)`, danh mục, contributors, ngân sách, mục tiêu tiết kiệm (tách riêng 4 trang) | P1 | Hoàn thành (`[x]`) |
| [SPEC-05](spec-05-calendar-tasks.md) | M05, M06 | Lịch sự kiện chung, nhắc nhở và phân công công việc gia đình | P1 | Hoàn thành (`[x]`) |
| [SPEC-06](spec-06-memories-media.md) | M07, M08 | Ký ức (`PRIVATE/FAMILY/GENEALOGY/CUSTOM`), Album & Upload/Tải Media qua Signed URL ngắn hạn | P1 | Hoàn thành (`[x]`) |
| [SPEC-07](spec-07-genealogy-governance.md) | M09, M10 | Cây gia phả chống chu trình, ghi chú, gộp hồ sơ, thùng rác 30 ngày, liên kết N–N, đổi đại diện đồng thuận, nhắc kế nhiệm 75/85/90 ngày & biểu quyết snapshot (P2–P10) | P1 | Hoàn thành (`[x]`) |
| [SPEC-08](spec-08-notifications-audit.md) | M11, M12 | Thông báo trong ứng dụng & Nhật ký kiểm toán (`audit_logs`) | P2 | Hoàn thành (`[x]`) |

---

## Nguyên tắc sử dụng Spec

1. Trước khi bắt đầu code một phân hệ, đọc đồng thời **Spec tương ứng**, [docs/tasks.md](../tasks.md) và [AGENTS.md](../../AGENTS.md).
2. Mọi quy tắc phân quyền, phạm vi dữ liệu và kiểm thử trong từng Spec là **bắt buộc**; không tự ý giản lược.
3. Với các điểm được gắn nhãn **Quyết định nghiệp vụ cần xác nhận**, hỏi người dùng chốt trước khi chuyển thành luật cố định trong code.
4. Sau khi hoàn thành và kiểm chứng từng hạng mục, cập nhật dấu `[x]` trong [docs/tasks.md](../tasks.md) và cập nhật [docs/handoff.md](../handoff.md).
