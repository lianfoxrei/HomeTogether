# SPEC-03 — M03: Family Management (Quản Lý Gia Đình)

- **Phân hệ SRS:** M03 (SRS Mục 6, Mục 7, Mục 29, Mục 40)
- **Trạng thái:** Chưa làm
- **Phụ thuộc:** SPEC-01, SPEC-02
- **Ưu tiên:** P0 (Nền tảng phạm vi dữ liệu cho Finance, Calendar, Tasks, Memories, Genealogy)

---

## 1. Mục tiêu & Phạm vi

Quản lý trọn vòng đời của một `Family`:
1. Tạo Family mới, xem danh sách các Family mà người dùng đang tham gia, xem & cập nhật thông tin Family.
2. Mời thành viên mới qua email (`family_invitations`), chấp nhận / từ chối / thu hồi lời mời.
3. Quản lý vai trò `OWNER`, `ADMIN`, `MEMBER`, `VIEWER` và ghi nhận lịch sử đổi vai trò (`family_role_histories`).
4. Chuyển quyền `OWNER`, rời Family và giải tán Family (`DISBANDED`).

---

## 2. Bảng Database liên quan

- `families`
- `family_members`
- `family_invitations` (hỗ trợ `invite_method`: `EMAIL` | `USERNAME`)
- `family_invite_links` (link mời / mã QR có hạn, `max_uses`, thu hồi)
- `family_join_requests` (yêu cầu tham gia từ link/QR chờ `OWNER`/`ADMIN` duyệt)
- `family_role_histories`
- `audit_logs`

---

## 3. Quy tắc nghiệp vụ & Phân quyền bắt buộc

- **Một người dùng có thể thuộc nhiều Family** với vai trò khác nhau ở từng Family.
- **Tạo Family (atomic transaction):** Tạo bản ghi `families` (với `default_representative_user_id = creatorId`) + tạo bản ghi `family_members` với `role = 'OWNER'`, `is_admin = true`, `status = 'ACTIVE'` trong cùng transaction.
- **Đảm bảo tối đa 1 `OWNER` và tối đa 1 `ADMIN` đang hoạt động (P1):** Khóa dòng `families` (`SELECT ... FOR UPDATE`) khi chuyển `OWNER` hoặc `ADMIN`. Một người có thể kiêm cả hai (`role = 'OWNER', is_admin = true`). `ADMIN` được phép **mời/duyệt thành viên** và **nhường (`transfer-admin`)** quyền `ADMIN` cho thành viên khác đang hoạt động, **không được bổ nhiệm thêm `ADMIN` mới**.
- **Người đại diện mặc định (P2):** Không mặc định cha hay mẹ; mặc định là người tạo Family / người được chỉ định trước (`default_representative_user_id`). Đổi người đại diện trong Gia phả cần đồng thuận cả hai bên.
- **Cô lập dữ liệu tuyệt đối:** Mọi API `/api/families/{familyId}/...` bắt buộc kiểm tra `currentUser` có bản ghi `family_members(status = 'ACTIVE')` trong đúng `familyId` đó.
- **Rời Family:** `OWNER` không được rời Family khi còn thành viên khác trừ khi đã chuyển `OWNER` trước hoặc thực hiện giải tán Family. Theo `docs/rbac-matrix.md` mục 2.1, `ADMIN` chỉ được tự rời nếu **không phải `ADMIN` duy nhất**.
- **Quyết định nghiệp vụ đã chốt (P1):** `ADMIN` được mời/duyệt thành viên và nhường quyền `ADMIN`, không bổ nhiệm thêm `ADMIN` mới (tối đa 1 `OWNER` và 1 `ADMIN`/Family).

---

## 4. API Specification

| Method | Endpoint | Quyền tối thiểu | Mô tả |
|---|---|---|---|
| `POST` | `/api/families` | Authenticated | Tạo Family mới, gán người tạo làm `OWNER` |
| `GET` | `/api/families` | Authenticated | Danh sách các Family mà user đang là thành viên `ACTIVE` |
| `GET` | `/api/families/{familyId}` | Member (`ACTIVE`) | Chi tiết Family + danh sách thành viên |
| `PATCH` | `/api/families/{familyId}` | `OWNER` / `ADMIN` | Cập nhật tên, mô tả, ảnh đại diện Family |
| `POST` | `/api/families/{familyId}/invitations` | `OWNER` / `ADMIN` | Mời thành viên bằng `email` (token 1 lần, hạn 7 ngày) hoặc `username` (khớp chính xác, người nhận bấm Chấp nhận) |
| `GET` | `/api/families/{familyId}/invitations` | `OWNER` / `ADMIN` | Danh sách lời mời đang chờ |
| `POST` | `/api/family-invitations/{invitationId}/accept-by-id` | Authenticated | Chấp nhận lời mời trực tiếp (từ danh sách lời mời của tôi) |
| `POST` | `/api/family-invitations/{invitationId}/reject-by-id` | Authenticated | Từ chối lời mời trực tiếp |
| `POST` | `/api/family-invitations/{token}/accept` | Authenticated | Chấp nhận lời mời bằng token từ email |
| `POST` | `/api/family-invitations/{token}/reject` | Authenticated | Từ chối lời mời bằng token |
| `POST` | `/api/families/{familyId}/invite-links` | `OWNER` / `ADMIN` | Tạo link mời / mã QR (có `expiresInHours`, `maxUses`) |
| `GET` / `DELETE` | `/api/families/{familyId}/invite-links` | `OWNER` / `ADMIN` | Xem & thu hồi link mời / mã QR |
| `POST` | `/api/family-invite-links/{token}/request-join` | Authenticated | Gửi yêu cầu tham gia (`PENDING`) từ link/QR |
| `GET` / `POST` | `/api/families/{familyId}/join-requests` | `OWNER` / `ADMIN` | Xem & duyệt (`approve`) / từ chối (`reject`) yêu cầu tham gia từ link/QR |
| `PATCH` | `/api/families/{familyId}/members/{userId}/role` | `OWNER` / `ADMIN` | Đổi vai trò `MEMBER` ↔ `VIEWER` + ghi `family_role_histories` (từ chối `409` nếu cố gán thêm `ADMIN`) |
| `POST` | `/api/families/{familyId}/transfer-admin` | Người đang giữ `ADMIN` (hoặc `OWNER` kiêm `ADMIN`) | Nhường quyền `ADMIN` cho thành viên `ACTIVE` khác (trong transaction có lock, tối đa 1 `ADMIN`) |
| `POST` | `/api/families/{familyId}/transfer-ownership` | `OWNER` | Chuyển quyền `OWNER` cho thành viên `ACTIVE` khác (trong transaction có lock) |
| `POST` | `/api/families/{familyId}/leave` | Member (trừ `OWNER` khi còn người khác) | Rời Family (`status = 'LEFT'`) |
| `POST` | `/api/families/{familyId}/disband` | `OWNER` | Giải tán Family (`status = 'DISBANDED'`, giữ dữ liệu lịch sử, không xóa cứng) |

---

## 5. Frontend & Giao diện

- `/app/families`: Danh sách các Family tham gia, nút **Tạo gia đình mới**, badge hiển thị lời mời đang chờ.
- `/app/families/:familyId`: Thông tin chung, danh sách thành viên kèm vai trò, modal mời thành viên, menu đổi vai trò / chuyển quyền trưởng nhóm / rời gia đình.

---

## 6. Tiêu chí nghiệm thu & Kiểm thử

- [ ] User thuộc Family A không thể xem/sửa Family B (`403 Forbidden`).
- [ ] Tạo Family tự động gán `OWNER` thành công; chuyển `OWNER` đảm bảo luôn có đúng 1 `OWNER` duy nhất.
- [ ] Đổi vai trò ghi đầy đủ `family_role_histories` và `audit_logs`.
- [ ] Lời mời hết hạn hoặc đã thu hồi không thể chấp nhận (`400` / `410`).
