# HomeTogether – Database Schema

**DBMS:** MySQL 8.0.16+  
**Storage engine:** InnoDB  
**Charset:** utf8mb4  
**Collation:** utf8mb4_0900_ai_ci  
**File triển khai:** `hometogether.sql`

## 1. Quy ước thiết kế

- Khóa chính dùng `bigint unsigned auto_increment`.
- Tiền dùng `decimal(15,2)`, không dùng `float`/`double`.
- Thời điểm lưu UTC bằng `datetime(3)`; tầng ứng dụng chịu trách nhiệm chuyển múi giờ.
- Các bảng có `created_at`, `updated_at` dùng timestamp nghiệp vụ; không phải bảng nào cũng cần cả hai.
- Dữ liệu cần khôi phục dùng `deleted_at` hoặc trạng thái tương ứng.
- `users` là tài khoản đăng nhập; `genealogy_persons` là hồ sơ con người trong gia phả. Hai khái niệm không đồng nhất.
- Không dùng cascade delete cho dữ liệu lịch sử quan trọng.
- Quyền phải được kiểm tra tại backend trên từng tài nguyên; frontend chỉ là lớp hiển thị.

## 2. Các quyết định mô hình hóa

### 2.1. Family và Gia phả là hai phạm vi độc lập

`family_members` lưu tư cách trong Family. `genealogy_families` lưu liên kết Family–Gia phả. `genealogy_family_members` lưu quyền thành viên trong từng liên kết. `genealogies.owner_user_id` lưu OWNER Gia phả hiện tại.

`OWNER Family`, `ADMIN Family`, `OWNER Genealogy`, `ADMIN đại diện Gia phả`, `EDITOR`, `VIEWER` không được gộp thành một enum vai trò chung.

### 2.2. Đại diện Family trên Gia phả

Mỗi liên kết Family–Gia phả có một `representative_user_id`. Đây là người đại diện có một phiếu biểu quyết cho Family đó. Ràng buộc người đại diện phải là thành viên Family hợp lệ được kiểm tra trong service và transaction vì MySQL không thể biểu đạt đầy đủ điều kiện liên bảng này bằng `check`.

### 2.3. Cử tri biểu quyết

Khi mở phiên, tạo snapshot trong `genealogy_vote_electorates`. Mỗi Family có tối đa một dòng snapshot và tối đa một ballot trong một phiên. Không tính lại mẫu số từ danh sách Family đang liên kết ở thời điểm chốt.

Với xóa nhánh: `required_participation = ceil(2 * total_families_snapshot / 3)`, số YES phải lớn hơn số NO. Với xóa Gia phả: mọi Family trong snapshot phải bỏ YES.

### 2.4. Hồ sơ Gia phả

Quan hệ cha/mẹ–con được lưu có hướng trong `genealogy_relationships` (`PARENT`: person_id là cha/mẹ, related_person_id là con). Quan hệ vợ/chồng lưu một lần theo cặp ID đã chuẩn hóa (`person_id < related_person_id`). Quan hệ anh/chị/em được suy ra, không lưu thành cạnh độc lập.

Kiểm tra vòng lặp, giới hạn tuổi, đại diện Family, quyền sửa/xóa và các quy tắc liên bảng phải thực hiện trong backend.

### 2.5. Ký ức

`memories` và `memory_albums` có `visibility`: `PRIVATE`, `FAMILY`, `GENEALOGY`, `CUSTOM`. `memory_custom_viewers` cấp quyền xem cụ thể. Một bản ghi ký ức chỉ thuộc tối đa một phạm vi chia sẻ tại một thời điểm; kiểm tra điều kiện `family_id`/`genealogy_id` theo `visibility` ở service.

### 2.6. Đóng góp giao dịch

`transaction_contributors` ghi người đóng góp/chi trả. Đây là phân rã nguồn đóng góp của một giao dịch, không phải giao dịch thu nhập thứ hai. Không cộng `transaction_contributors.amount` thêm lần nữa vào tổng thu/chi.

## 3. Danh mục bảng

| Nhóm | Bảng |
|---|---|
| Tài khoản & xác thực | `users`, `auth_identities`, `password_reset_tokens`, `email_verification_tokens`, `user_sessions`, `login_history` |
| Family | `families`, `family_members`, `family_invitations`, `family_role_histories`, `family_settings` |
| Tài chính | `finance_categories`, `finance_transactions`, `transaction_contributors`, `family_budgets`, `savings_goals` |
| Lịch/công việc | `family_events`, `event_participants`, `family_tasks` |
| Ký ức/media | `media_files`, `memory_albums`, `album_media`, `memories`, `memory_custom_viewers`, `memory_media` |
| Gia phả | `genealogies`, `genealogy_families`, `genealogy_family_members`, `genealogy_invitations`, `genealogy_link_requests`, `genealogy_persons`, `genealogy_relationships`, `genealogy_notes`, `genealogy_events`, `genealogy_branches`, `genealogy_branch_persons`, `genealogy_person_merge_histories` |
| Quản trị Gia phả | `genealogy_votes`, `genealogy_vote_electorates`, `genealogy_vote_ballots`, `genealogy_trash_items`, `genealogy_owner_histories`, `genealogy_succession_requests` |
| Hệ thống | `notifications`, `audit_logs` |

## 4. Xác thực, tài khoản Google và lịch sử đăng nhập

### `users`
- `password_hash` được phép `NULL` đối với tài khoản OAuth-only. Tài khoản đăng nhập bằng mật khẩu bắt buộc phải có hash hợp lệ (BCrypt/Argon2); tuyệt đối không lưu mật khẩu thô.
- `failed_login_attempts` và `locked_until` hỗ trợ cơ chế đếm số lần đăng nhập sai liên tiếp và khóa tạm thời chống brute-force; không ảnh hưởng đến trạng thái khóa vĩnh viễn `status = 'LOCKED'`.

### `auth_identities`
- Liên kết một người dùng HomeTogether với danh tính từ nhà cung cấp OAuth/OIDC (`provider = 'GOOGLE'`).
- Với Google, `provider_subject` lưu claim `sub` đã xác minh từ Google ID token; không dùng email làm định danh nhà cung cấp.
- Ràng buộc unique trên `(provider, provider_subject)` ngăn một danh tính Google liên kết với nhiều tài khoản; unique trên `(user_id, provider)` giới hạn một danh tính Google mỗi tài khoản.
- Không lưu access token hoặc refresh token Google trong bảng này.

### `email_verification_tokens` và `password_reset_tokens`
- Lưu giá trị băm SHA-256 (`token_hash`, unique) của mã OTP / token xác minh email (`OTP`, `LINK`) và token đặt lại mật khẩu dùng một lần.
- Có `expires_at` (UTC) và `used_at` để ngăn tái sử dụng; `email_verification_tokens` lưu thêm `failed_attempts` để giới hạn số lần nhập sai mã xác minh.

### `user_sessions`
- Lưu phiên đăng nhập, `token_family_id`, `refresh_token_hash` và `previous_refresh_token_hash` để hỗ trợ **Refresh Token Rotation** và phát hiện tái sử dụng token đã bị xoay vòng (`TOKEN_REUSE_DETECTED`).
- Lưu đầy đủ thông tin thiết bị tham khảo (`device_id`, `device_type` thuộc `DESKTOP|LAPTOP|MOBILE|TABLET|OTHER|UNKNOWN`, `device_name`, `operating_system`, `os_version`, `browser`, `browser_version`, `user_agent`) và địa chỉ IP (`ip_address`).
- Lưu vị trí gần đúng (`location_country`, `location_region`, `location_city`, `location_latitude`, `location_longitude`), nguồn vị trí (`location_source` thuộc `IP_GEOLOCATION|GPS|UNKNOWN`), thời điểm xác định (`location_resolved_at`) và thời điểm người dùng đồng ý cấp GPS (`location_consent_at`). Không yêu cầu quyền GPS để đăng nhập.
- Lưu vòng đời phiên: `created_at`, `last_seen_at`, `expires_at`, `logged_out_at`, `revoked_at`, `revoked_reason`, `updated_at`.

### `login_history`
- Lưu mọi lần đăng nhập với `login_method` (`PASSWORD`, `GOOGLE`), `outcome` (`SUCCESS`, `FAILED`, `BLOCKED`), `failure_reason`, thời điểm `occurred_at` (UTC), thông tin thiết bị, IP, vị trí (`location_source` thuộc `IP_GEOLOCATION|GPS|UNKNOWN`, `location_resolved_at`) và cờ cảnh báo bất thường (`is_suspicious`, `suspicious_reason`).
- `user_id` và `session_id` đều cho phép `NULL` đối với lần đăng nhập thất bại/bị chặn không xác định được tài khoản hoặc chưa tạo phiên.
- Lịch sử được lưu độc lập với `user_sessions` để vẫn còn dữ liệu sau khi phiên bị đăng xuất, thu hồi hoặc hết hạn.

### Quy tắc triển khai bảo mật
1. Backend phải xác minh chữ ký, `iss`, `aud`, `exp` và `nonce` của Google ID token; không tin email/profile do frontend tự gửi.
2. Không tự động liên kết tài khoản chỉ vì trùng email Google; yêu cầu người dùng đăng nhập vào tài khoản hiện có và chủ động liên kết trong Cài đặt bảo mật.
3. Khi đăng nhập thành công, tạo `user_sessions`, ghi `login_history` (`SUCCESS`), cập nhật `users.last_login_at` và ghi `audit_logs` trong cùng transaction. Khi thất bại/bị chặn, ghi `login_history` và `audit_logs` nhưng không tạo phiên.
4. Khi đăng xuất hoặc thu hồi từ xa, đặt `logged_out_at`/`revoked_at` và `revoked_reason`; không xóa `login_history`.
5. Tên thiết bị, `device_id` và User-Agent chỉ mang tính mô tả tham khảo, không phải định danh phần cứng tin cậy.
6. Vị trí suy ra từ IP (`IP_GEOLOCATION`) chỉ gần đúng; nếu không xác định được thì lưu `UNKNOWN` và vẫn cho đăng nhập. Chỉ lưu GPS khi người dùng chủ động cấp quyền.
7. Chỉ chủ tài khoản được xem `user_sessions` và `login_history` của mình; OWNER/ADMIN Family hoặc Gia phả không có quyền truy cập.
8. Lưu Google client secret trong secret manager hoặc biến môi trường, không đưa vào SQL hay mã nguồn.

## 5. Lưu ý triển khai

1. Các unique constraint có `deleted_at` không tự động bỏ qua bản ghi soft-delete. Khi tái sử dụng email hoặc membership, cần quy trình phục hồi/cập nhật bản ghi thay vì insert trùng.
2. MySQL không có partial unique index theo điều kiện `status = 'ACTIVE'`. Vì vậy các ràng buộc “chỉ một bản ghi ACTIVE” phải được bảo vệ bằng transaction, khóa dòng cha (`select ... for update`) và kiểm tra service. Có thể bổ sung cột generated nếu cần cưỡng chế ở DB.
3. Các cột `entity_type/entity_id` trong `audit_logs` và `genealogy_trash_items` là polymorphic reference, không thể có FK trực tiếp tới nhiều bảng. Backend phải xác thực đối tượng.
4. `genealogy_votes.target_branch_id` là ID nhánh. Bản SQL hiện tại định nghĩa `genealogy_branches` để nhánh có định danh ổn định; thành viên nhánh được nối qua `genealogy_branch_persons`.
5. `genealogy_persons.merged_into_person_id` không cascade; service phải kiểm tra cùng một Gia phả và bảo toàn quan hệ/ghi chú.
6. Không lưu URL public cố định cho media riêng tư. API cấp signed URL sau khi kiểm tra quyền.
7. Quyền của `EDITOR` đối với thao tác xóa người/ghi chú và thời hạn lưu thùng rác vẫn cần chốt nghiệp vụ; schema cho phép kiểm soát ở service.
8. Không đưa `run`/`test` commands vào tài liệu này; quy trình vận hành cần được thống nhất riêng theo môi trường dự án.

## 6. Mermaid ERD

Xem file `erd.mmd` đi kèm. Sơ đồ thể hiện các quan hệ chính; bảng lịch sử và bảng nối được mô tả đầy đủ trong phần danh mục và SQL.



---

## Cập nhật theo 10 Quyết định Chính sách (Migration `001_policy_decisions_1_to_10.sql`, 2026-12-17)

| Bảng | Thay đổi | Quyết định |
|---|---|---|
| `family_members` | Thêm `is_admin` (`boolean`, default `false`), 2 cột generated `active_owner_guard` / `active_admin_guard` kèm `UNIQUE KEY` (`uk_family_single_active_owner`, `uk_family_single_active_admin`) | **P1** (tối đa 1 `OWNER` và 1 `ADMIN`/Family; 1 người có thể kiêm cả hai) |
| `families` | Thêm `default_representative_user_id` (FK → `users.id`, mặc định `created_by`) | **P2** (đại diện mặc định) |
| `genealogy_representative_change_requests` | Bảng mới theo dõi yêu cầu đổi đại diện cần đồng thuận cả 2 bên (`current_rep_consented_at`, `proposed_rep_consented_at`) | **P2** (đổi đại diện đồng thuận) |
| `genealogy_vote_electorates` | Thêm `link_status` (`ACTIVE` / `DISCONNECTED`), `disconnected_at` | **P4** (Family ngắt kết nối khi đang biểu quyết) |
| `genealogy_votes` | Thêm `closed_early`, `close_reason`, `auto_finalized` (default `true`); mở rộng `vote_type` thêm `OWNER_SUCCESSION` | **P5, P6, P7** |
| `genealogies` | Thêm `inactivity_threshold_days` (default `90`), `owner_last_active_at`, `inactivity_reminder_75_sent_at`, `inactivity_reminder_85_sent_at`, `inactivity_reminder_90_sent_at` | **P7** (kế nhiệm 90 ngày, nhắc ngày 75/85/90) |
| `genealogy_succession_requests` | Thêm `trigger_type` (`MANUAL`, `INACTIVITY_AUTO_ADMIN`, `INACTIVITY_VOTE`), `vote_id` (FK → `genealogy_votes.id`) | **P7** |
| `genealogy_trash_items` | Thêm `expires_at` (`deleted_at + 30 day`) và index `idx_genealogy_trash_expires` | **P8** (thùng rác lưu 30 ngày) |
| `genealogy_families`, `genealogy_invitations`, `genealogy_link_requests` | Thêm `relationship_label` (`varchar(100)`, default `'OTHER'`) | **P9** (N–N Family ↔ Genealogy kèm nhãn quan hệ) |


---

## Cập nhật Username & 3 Phương thức Mời (Migration `002_username_and_invite_methods.sql`, 2026-12-17)

| Bảng | Thay đổi | Quy tắc |
|---|---|---|
| `users` | Thêm `username` (`varchar(30)`, `NULL`, `UNIQUE`, `lowercase`), `username_changed_at` (`datetime(3)`) | **P11** — Handle định danh, không làm khóa chính, đổi tối đa 30 ngày/lần |
| `family_invitations` | Đổi `invited_email` thành `NULL`, thêm `invite_method` (`EMAIL` / `USERNAME`), index `(invited_user_id, status)` | **P12** — Mời qua Email hoặc `@username` |
| `family_invite_links` | Bảng mới: `token_hash` (SHA-256), `max_uses`, `used_count`, `expires_at`, `revoked_at`, `revoked_by` | **P12** — Link mời / Mã QR Family |
| `family_join_requests` | Bảng mới: `family_id`, `invite_link_id`, `user_id`, `status` (`PENDING`/`APPROVED`/`REJECTED`/`CANCELLED`), `reviewed_by`, `reviewed_at` | **P12** — Yêu cầu từ Link/QR chờ `OWNER`/`ADMIN` duyệt |
| `genealogy_invite_links` & `genealogy_link_requests` | Bảng `genealogy_invite_links` (kèm `default_relationship_label`) và thêm `invite_link_id` FK vào `genealogy_link_requests` | **P12** — Link mời / Mã QR Gia phả chờ duyệt đồng thuận |
