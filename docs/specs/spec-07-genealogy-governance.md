# SPEC-07 — M09 & M10: Cây Gia Phả, Liên Kết Family & Biểu Quyết Đồng Thuận

- **Phân hệ SRS:** M09, M10 (SRS Mục 14–22, Mục 33–36, Mục 41–44)
- **Trạng thái:** Chưa làm
- **Phụ thuộc:** SPEC-03 (Family Management)
- **Ưu tiên:** P1 (Tính năng khác biệt cốt lõi của HomeTogether)

---

## 1. Mục tiêu & Phạm vi

Xây dựng hệ thống Gia phả nhiều thế hệ theo mô hình **liên kết các khối `Family` — đồng thuận, không độc đoán**:
1. **Cây Gia phả (M09):** Tạo Gia phả, CRUD hồ sơ người (`genealogy_persons`), ghi chú, quan hệ cha-con (có hướng) và vợ-chồng (cặp ID chuẩn hóa), chống chu trình huyết thống, gộp hồ sơ trùng có lịch sử, thùng rác & khôi phục.
2. **Quản trị & Biểu quyết (M10):** Mời / xin liên kết Family vào Gia phả, chỉ định đại diện `ADMIN` cho từng Family, phân quyền `EDITOR` (>=18 tuổi) / `VIEWER` (<18 tuổi), mở & bỏ phiếu biểu quyết theo **electorate snapshot**, và chuyển giao `OWNER Genealogy`.

---

## 2. Bảng Database liên quan

- `genealogies`, `genealogy_families`, `genealogy_family_members`, `genealogy_invitations`, `genealogy_invite_links`, `genealogy_link_requests`
- `genealogy_persons`, `genealogy_notes`, `genealogy_relationships`, `genealogy_events`, `genealogy_branches`, `genealogy_branch_persons`, `genealogy_person_merge_histories`
- `genealogy_votes`, `genealogy_vote_electorates`, `genealogy_vote_ballots`
- `genealogy_owner_histories`, `genealogy_succession_requests`, `genealogy_trash_items`, `audit_logs`

---

## 3. Quy tắc nghiệp vụ bất biến (theo `AGENTS.md` mục 2 & 4)

- **Tách biệt phạm vi:** Liên kết Family vào Gia phả **không bao giờ** chuyển quyền sở hữu dữ liệu Family (tài chính, lịch, việc nhà, ký ức riêng).
- **Tách biệt `User` và `GenealogyPerson`:** Hồ sơ người trong cây gia phả là thực thể độc lập với tài khoản đăng nhập.
- **Tách biệt `created_by` và `owner_user_id`:** `genealogies.owner_user_id` là chủ sở hữu hiện tại; `created_by` giữ nguyên người khởi tạo ban đầu.
- **Độ tuổi & quyền chỉnh sửa:**
  - `EDITOR`: phải **>= 18 tuổi** và thuộc một Family đang liên kết chủ động (`ACTIVE`) với Gia phả.
  - `VIEWER`: **< 18 tuổi**, chỉ đọc.
  - Yêu cầu liên kết đang `PENDING` **không cấp quyền** xem hay chỉnh sửa Gia phả.
- **Nguyên tắc biểu quyết công bằng:**
  - Mỗi Family liên kết `ACTIVE` có **đúng 1 đại diện `ADMIN`** và **tối đa 1 lá phiếu** cho mỗi phiên biểu quyết.
  - `OWNER Genealogy` **không có thêm phiếu riêng**; nếu đồng thời là đại diện của một Family liên kết thì chỉ bỏ đúng 1 phiếu của Family đó.
  - **Chốt snapshot cử tri (`genealogy_vote_electorates`) ngay khi mở biểu quyết** (khóa dòng `genealogies`). Tuyệt đối không tính mẫu số theo số link hiện tại khi đóng phiếu.
  - `OWNER` **không được ghi đè** kết quả biểu quyết đã tính.
- **Toàn vẹn đồ thị quan hệ:**
  - Chặn tự liên kết (`parent_id == child_id`, `person_a == person_b`) và **chặn mọi chu trình tổ tiên (ancestry cycles)** bằng kiểm tra BFS/DFS trong transaction.
  - Lưu vợ-chồng 1 lần theo thứ tự chuẩn `person_low_id < person_high_id`.
  - Suy dẫn anh/chị/em từ cha/mẹ chung, không lưu cạnh sibling trùng.
- **Gộp hồ sơ trùng:** Bảo toàn toàn bộ quan hệ, ghi chú, nguồn gốc và tạo bản ghi trong `genealogy_person_merges`.

### Quyết định nghiệp vụ đã chốt (2026-12-17, P2–P10)
- **P2 (Đại diện):** Không mặc định cha hay mẹ; mặc định là người tạo Family / người được chỉ định trước. Đổi đại diện cần đồng thuận cả hai bên qua `genealogy_representative_change_requests`.
- **P3 (Quyền EDITOR):** `EDITOR` chỉ được **thêm và sửa**, **không có quyền xóa (kể cả xóa mềm)**.
- **P4 (Ngắt kết nối khi đang biểu quyết):** Phiếu chưa bỏ không tính; phiếu đã bỏ giữ nguyên trong snapshot; đánh dấu `genealogy_vote_electorates.link_status = 'DISCONNECTED'` và ghi `audit_logs`.
- **P5 (Đóng sớm branch vote):** Chỉ đóng sớm khi kết quả **không thể đảo ngược** (`> 50%` hoặc `100%` tổng snapshot); còn lại chờ đến `ends_at`.
- **P6 (Tự động chốt):** Kết quả biểu quyết **tự động chốt (`auto_finalized = true`)** khi đóng, không cần `OWNER` xác nhận.
- **P7 (Kế nhiệm):** Ngưỡng không hoạt động **90 ngày**; gửi email nhắc ở ngày **75, 85, 90**. Sau 90 ngày chuyển quyền cho `ADMIN` lâu năm nhất hoặc mở biểu quyết `OWNER_SUCCESSION`.
- **P8 (Thùng rác):** Lưu **30 ngày** (`expires_at`) trước khi xóa vĩnh viễn. Người tạo, `ADMIN` hoặc `OWNER` được khôi phục theo đúng phạm vi dữ liệu.
- **P9 (N–N Family ↔ Genealogy):** Không giới hạn cứng số lượng Gia phả/Family (bên nội, bên ngoại, bố mẹ nuôi...). Mỗi liên kết gắn `relationship_label` và duyệt đồng thuận.
- **P10 (Snapshot bất biến):** Thay đổi thành viên khi biểu quyết đang mở không làm hỏng snapshot; danh sách cử tri cố định tại thời điểm mở biểu quyết.

---

## 4. API Specification

| Method | Endpoint | Quyền tối thiểu | Mô tả |
|---|---|---|---|
| `POST` | `/api/genealogies` | Đại diện Family hợp lệ | Tạo Gia phả mới (gán `created_by` và `owner_user_id`) |
| `GET` | `/api/genealogies` | Authenticated | Danh sách Gia phả mà user có quyền truy cập |
| `POST` | `/api/genealogies/{id}/links/request` | Đại diện Family | Family gửi yêu cầu liên kết (`PENDING`) |
| `POST` | `/api/genealogies/{id}/links/{linkId}/approve` | `OWNER Genealogy` | Duyệt liên kết Family (`ACTIVE`), gán đại diện `ADMIN` và khởi tạo quyền thành viên theo độ tuổi |
| `GET` | `/api/genealogies/{id}/tree` | Thành viên Gia phả | Trả dữ liệu cây phân trang / theo nhánh (tránh N+1, hỗ trợ mở rộng từng nhánh) |
| `POST` / `PATCH` | `/api/genealogies/{id}/persons` | `EDITOR` / `ADMIN` / `OWNER` | Tạo / cập nhật hồ sơ người |
| `POST` | `/api/genealogies/{id}/relations/parent-child` | `EDITOR` / `ADMIN` / `OWNER` | Thêm quan hệ cha-con (kiểm tra cycle trong transaction) |
| `POST` | `/api/genealogies/{id}/relations/spouse` | `EDITOR` / `ADMIN` / `OWNER` | Thêm quan hệ vợ-chồng theo cặp ID chuẩn hóa |
| `POST` | `/api/genealogies/{id}/persons/merge` | `ADMIN` / `OWNER` | Gộp hồ sơ trùng + lưu `genealogy_person_merges` |
| `POST` | `/api/genealogies/{id}/votes` | `ADMIN` / `OWNER` | Mở phiên biểu quyết + chốt `genealogy_vote_electorates` |
| `POST` | `/api/genealogies/{id}/votes/{voteId}/ballots` | Đại diện `ADMIN` thuộc snapshot | Bỏ phiếu (tối đa 1 phiếu / Family) |
| `GET` / `POST` | `/api/genealogies/{id}/trash` | `ADMIN` / `OWNER` | Xem thùng rác và khôi phục bản ghi đã soft-delete |

---

## 5. Frontend & Giao diện

- `/app/genealogy`: Danh sách Gia phả, nút tạo Gia phả, canvas cây gia phả 2D tương tác mượt (phóng to, thu nhỏ, kéo thả, mở/thu gọn nhánh, tìm kiếm thành viên, bảng chi tiết hồ sơ, gộp hồ sơ, thùng rác).
- `/app/genealogy/:id/governance`: Quản lý Family liên kết & đại diện `ADMIN`, danh sách phiên biểu quyết đang mở kèm thời hạn, nút bỏ phiếu và lịch sử kết quả.

---

## 6. Tiêu chí nghiệm thu & Kiểm thử

- [ ] Test bắt buộc: Tạo chu trình `A -> B -> C -> A` bị từ chối (`400 Bad Request`).
- [ ] Test bắt buộc: Thành viên < 18 tuổi (`VIEWER`) gọi API sửa/thêm người bị từ chối (`403`).
- [ ] Test bắt buộc: Family có link `PENDING` không xem/sửa được cây Gia phả (`403`).
- [ ] Test bắt buộc: Mỗi Family chỉ bỏ được tối đa 1 phiếu (`409` nếu bỏ lần 2); `OWNER` không có phiếu riêng thứ 2; mẫu số tính theo snapshot cử tri khi mở phiếu.
- [ ] Test bắt buộc: Gộp hồ sơ giữ nguyên quan hệ, ghi chú và sinh bản ghi `genealogy_person_merges`.
