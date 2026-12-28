# HomeTogether — Danh sách Công việc (Master Task Board)

> **Quy ước trạng thái:**
> - `[x]` Đã hoàn thành và đã kiểm chứng
> - `[/]` Đang triển khai
> - `[ ]` Chưa làm (cần triển khai theo `docs/SRS.md`)
>
> **Quy định bắt buộc cho AI:** Luôn đọc `docs/tasks.md` (và `docs/handoff.md`) trước khi bắt đầu công việc. Khi làm xong và kiểm chứng đạt, cập nhật ngay trạng thái sang `[x]` và làm mới mục "Bước tiếp theo".

---

## Tóm tắt nhanh hiện tại

### Việc đã xong nổi bật
- Hoàn thiện và đồng bộ bộ tài liệu `docs/SRS.md`, `docs/rbac-matrix.md`, `docs/database/db-schema.md`, `docs/database/erd.mmd` và `database/hometogether.sql` (45 bảng InnoDB `utf8mb4`).
- Import đủ 45 bảng vào MySQL 8 cục bộ (`hometogether_db`) và khởi chạy thành công Spring Boot Backend (`:8080`) với `ddl-auto: validate`.
- Xây dựng hoàn chỉnh **Landing Page** chuẩn SaaS thương mại (không dùng Three.js/WebGL), đa ngôn ngữ **4 ngôn ngữ** (`vi`, `en`, `ja`, `zh-CN`), **Light/Dark Mode**, bộ thẻ **6 Tính năng nổi bật 3D Spotlight**, logo `BrandMark` mới, Footer 4 cột chuyên nghiệp, Navbar không lỗi dropdown.
- Triển khai **M01 Authentication (Core)** cả Backend & Frontend: Đăng ký, Đăng nhập Email/Mật khẩu, Đăng nhập/Đăng ký Google OAuth 2.0 (xác minh ID Token tại Backend), Quên mật khẩu, Đặt lại mật khẩu, chính sách token **Access 1 ngày / Refresh 3 ngày / Duy trì đăng nhập 7 ngày**, xoay vòng Refresh Token kèm phát hiện tái sử dụng, khóa tạm sau 5 lần sai, lưu `user_sessions` và `login_history`.
- Hoàn thành **SPEC-01 (M01 Auth Nâng cao)** & **SPEC-02 (M02 Profile & App Shell)** + `AuditService` dùng chung: `JwtAuthenticationFilter` (`401` JSON), `logout`, `logout-all`, `change-password`, `google/link`, `google/unlink`, `GET/DELETE /api/users/me/sessions`, `GET /api/users/me/login-history`, phát hiện thiết bị mới (`NEW_DEVICE`), `GET/PATCH /api/users/me` (tự động tái đánh giá quyền độ tuổi `VIEWER ↔ EDITOR` trên `genealogy_family_members`), `GET /api/dashboard/summary`, Frontend `ProtectedRoute`, `AppShellPage`, `/app/profile`, `/app/security` (4 ngôn ngữ, Light/Dark Mode), và **20/20 unit tests** pass.
- Đồng bộ tên bảng SQL thực tế (`database/hometogether.sql`) và quy tắc RBAC (`docs/rbac-matrix.md`) vào bộ `docs/specs/spec-02..07`.

- Hoàn thành toàn bộ **8 Spec (`SPEC-01 → SPEC-08`)** kèm **57/57 unit tests** pass và giao diện **Liquid Glass** đồng bộ 4 ngôn ngữ (`vi`, `en`, `ja`, `zh-CN`) + Light/Dark Mode:
  - **SPEC-03 (M03):** Family Management (P1, P11, P12 — 3 phương thức mời Email / `@username` / Link & QR, duyệt yêu cầu, chuyển `OWNER`/`ADMIN`, Navbar Family Switcher).
  - **SPEC-04 (M04):** Family Finance tách riêng 4 màn hình độc lập: Giao dịch (`/app/finance`), Ngân sách (`/app/finance/budgets`), Mục tiêu tiết kiệm (`/app/finance/goals`), Danh mục chi tiêu (`/app/finance/categories`).
  - **SPEC-05 (M05, M06):** Family Calendar & Family Tasks.
  - **SPEC-06 (M07, M08):** Memories (`PRIVATE`/`FAMILY`/`GENEALOGY`/`CUSTOM`) & Albums (`/app/memories`).
  - **SPEC-07 (M09, M10):** Genealogy Tree chống chu trình, Thùng rác 30 ngày (P8), Liên kết N–N (P9), `EDITOR` chỉ thêm/sửa (P3), Biểu quyết snapshot bất biến + tự động chốt (P4, P5, P6, P10) (`/app/genealogy`).
  - **SPEC-08 (M11, M12):** Thông báo trong ứng dụng & Nhật ký hoạt động quản trị (`GET /api/families/{familyId}/audit-logs`, `GET /api/genealogies/{genealogyId}/audit-logs`).

### Việc đang làm (`[/]`)
- Không có hạng mục dở dang; **100% các Spec (`SPEC-01 → SPEC-08`) và hạng mục hạ tầng sản xuất đã hoàn thành**.

### Bước tiếp theo ưu tiên ngay (Recommended Next Steps)
- Dự án đã sẵn sàng kiểm thử UAT toàn trình trên `http://localhost:5173` (hoặc triển khai Docker Production qua `docker compose up -d --build`).

---

## M00. Hạ tầng, Tài liệu & Trang giới thiệu (Landing Page)

- [x] Thiết kế và đồng bộ `docs/SRS.md`, `docs/rbac-matrix.md`, `docs/database/db-schema.md`, `docs/database/erd.mmd`
- [x] Hoàn thiện script `database/hometogether.sql` (45 bảng, FK/index/check đầy đủ) và import vào MySQL 8 cục bộ
- [x] Khởi tạo cấu trúc Modular Monolith (`backend/` Spring Boot 3.4 + Java 21 + Maven Wrapper, `frontend/` React 19 + Vite + Tailwind CSS 4 + TypeScript)
- [x] Thiết kế hệ thống đa ngôn ngữ 4 ngôn ngữ (`vi`, `en`, `ja`, `zh-CN`) và chuyển đổi Sáng/Tối/Hệ thống (`ThemeContext`)
- [x] Hoàn thiện Landing Page chuẩn SaaS thương mại (Hero 2 cột + preview 4 tab đồng đều, 6 Tính năng nổi bật 3D Spotlight, Ký ức WebP, Cây gia phả, Footer 4 cột, Logo `BrandMark` mới)
- [x] Loại bỏ hoàn toàn Three.js / WebGL và tối ưu toàn bộ ảnh sang WebP nhẹ
- [x] Sửa lỗi dropdown Navbar (`LanguageSwitcher`, `ThemeSwitcher`) và lỗi ô nhập liệu Dark Mode
- [x] Lập nguyên tắc UI copy đời thường (không lộ chi tiết kỹ thuật TTL/DB cho người dùng cuối) và chuẩn **Liquid Glass tinh gọn** cho toàn bộ màn hình sau đăng nhập (`/app/*`) vào `AGENTS.md` mục 10 & 11
- [x] Tạo màn hình Loading vòng tròn tiến độ quay liên tục bằng GSAP (`LoadingScreen.tsx`, `/loading`), trang 404 ngộ nghĩnh sinh động (`NotFoundPage.tsx`), đồng bộ nửa trái AuthPage ở Light Mode, sửa rò rỉ thông báo lỗi giữa các trang Auth và đổi nhãn sang "Cây gia phả" (4 ngôn ngữ)
- [x] Cấu hình Cloudinary (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` trong `.env`) để upload ảnh/video Ký ức và phát qua Signed URL ngắn hạn HMAC-SHA256
- [x] Tích hợp `spring-boot-starter-mail` + `EmailOtpService` gửi email OTP HTML qua SMTP (`MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM` trong `.env` / `.env.example`)
- [x] Đã điền cấu hình SMTP thực (`smtp.gmail.com`) trong `.env`
- [x] Hoàn thiện `docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile` và cấu hình Nginx Reverse Proxy (`infra/nginx/default.conf`) cho môi trường production

---

## M01. Authentication & Bảo mật Tài khoản

- [x] Chính sách Token: Access Token **1 ngày** (`86400s`), Refresh Token mặc định **3 ngày** (`259200s`), Duy trì đăng nhập **7 ngày** (`604800s`)
- [x] Backend: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/google`, `POST /api/auth/refresh`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET /api/auth/config`
- [x] Backend: Xác minh Google ID Token server-side (`iss`, `aud`, `exp`, `sub`), lưu `auth_identities`, không tự động gộp tài khoản trùng email
- [x] Backend: Lưu SHA-256 hash cho Refresh Token & Reset Token, Refresh Token Rotation + phát hiện reuse (`TOKEN_REUSE_DETECTED`), khóa tạm 15 phút sau 5 lần sai
- [x] Backend: Ghi nhận đồng bộ `user_sessions` và `login_history` (`SUCCESS` / `FAILED` / `BLOCKED`) kèm IP, thiết bị, trình duyệt, hệ điều hành
- [x] Frontend: Trang Đăng nhập (`/login`), Đăng ký (`/register` có nhập lại mật khẩu, 2 checkbox điều khoản & email ưu đãi, nhập OTP 6 số trực tiếp trên cùng trang), Quên mật khẩu tách 3 bước (`/forgot-password` → `/forgot-password/verify-otp` → `/reset-password`), trang `/privacy` & `/terms`, Google Sign-In, nút & checkbox đồng bộ màu indigo
- [x] Backend: `JwtAuthenticationFilter` xác thực Bearer JWT Access Token cho các endpoint cần đăng nhập và gắn `CurrentUser` vào `SecurityContext`
- [x] Backend: `POST /api/auth/logout`, `POST /api/auth/logout-all`, `POST /api/auth/change-password`
- [x] Backend: `POST /api/auth/verify-email` và `POST /api/auth/resend-verification` (OTP 6 số băm SHA-256, tối đa 5 lần sai, cooldown 60s) và đổi `forgot-password` / `reset-password` sang OTP 6 số
- [x] Backend: `POST /api/auth/google/link` và `DELETE /api/auth/google/unlink` (chặn hủy nếu chưa đặt mật khẩu)
- [x] Backend: `GET /api/users/me/sessions`, `DELETE /api/users/me/sessions/{sessionId}`, `GET /api/users/me/login-history` (chỉ chính chủ tài khoản được xem)
- [x] Backend: Phát hiện đăng nhập bất thường từ thiết bị mới (`is_suspicious`, `NEW_DEVICE`, không tự động khóa) và ghi đồng bộ `audit_logs`
- [x] Backend: Tích hợp dịch vụ IP Geolocation (`IpGeolocationService` với `IP_GEOLOCATION` và fallback an toàn `UNKNOWN` theo SRS 23.6, không bao giờ chặn đăng nhập)
- [x] Frontend: Trang xác minh email (`/verify-email`)
- [x] Frontend: Màn hình Cài đặt bảo mật tài khoản (`/app/security`: đổi mật khẩu, liên kết/hủy Google, danh sách thiết bị đang đăng nhập có nhãn "Thiết bị này", đăng xuất từng thiết bị / tất cả thiết bị khác, lịch sử đăng nhập phân trang + modal chi tiết)
- [x] Kiểm thử tự động (Unit Tests) cho JWT parsing, `JwtAuthenticationFilter`, `logout`, `logout-all`, `change-password`, `google/link`, `google/unlink` và cô lập phiên (`20/20` tests pass; Integration tests với DB thực sẽ bổ sung thêm khi mở rộng SPEC-03+)

---

## M02. User Profile & Không gian ứng dụng chính (App Shell)

- [x] Backend: `GET /api/users/me`, `PATCH /api/users/me` (cập nhật họ tên, ngày sinh, giới tính, số điện thoại, ảnh đại diện) và `GET /api/dashboard/summary`
- [x] Backend: Khi `date_of_birth` thay đổi, tự động đánh giá lại quyền theo độ tuổi (`EDITOR` >= 18, `VIEWER` < 18, giữ nguyên `ADMIN`) trên `genealogy_family_members`
- [x] Frontend: Xây dựng App Shell sau đăng nhập (`AppShellPage` + `ProtectedRoute` có sidebar, Dashboard tổng quan dùng số liệu thật)
- [x] Frontend: Trang Hồ sơ cá nhân (`/app/profile`) và lưu tùy chọn ngôn ngữ / theme
- [x] Backend: `GET /api/users/me`, `PATCH /api/users/me` hỗ trợ `username` (unique, lowercase, đổi tối đa 30 ngày/lần) và `GET /api/users/lookup?username=...` (khớp chính xác, không lộ email/SĐT)

---

## M03. Family Management

- [x] Backend: Tạo Family (`POST /api/families`) tự động gán người tạo làm `OWNER` (`is_admin = true`) và `default_representative_user_id` trong cùng transaction
- [x] Backend: Danh sách Family của người dùng (`GET /api/families`), chi tiết Family (`GET /api/families/{familyId}`), cập nhật thông tin (`PATCH`)
- [x] Backend: Hỗ trợ 3 phương thức mời thành viên (`EMAIL` token 1 lần 7 ngày, `@username` khớp chính xác, Link mời / Mã QR qua `family_invite_links` + duyệt `family_join_requests`)
- [x] Backend: Phân quyền `OWNER`, `ADMIN`, `MEMBER`, `VIEWER` (tối đa 1 `OWNER` + 1 `ADMIN` theo P1, `transfer-admin`), lưu lịch sử đổi vai trò (`family_role_histories`)
- [x] Backend: Chuyển quyền `OWNER` (lock row Family), rời Family, giải tán Family (`DISBANDED`)
- [x] Frontend: Danh sách Family, Tạo Family, Chi tiết Family, Quản lý thành viên & lời mời (3 tab Email / `@username` / Link & QR, duyệt yêu cầu tham gia, Liquid Glass UI, trang Tổng quan `/app` là trang Gia đình và khóa các mục khác khi chưa có Family)
- [x] Kiểm thử cô lập dữ liệu giữa các Family (cross-Family access prevention — `FamilyServiceTest`)

---

## M04. Family Finance (Thu chi, Ngân sách & Quỹ chung)

- [x] Backend: Quản lý danh mục `INCOME` / `EXPENSE` (hệ thống `FinanceCategorySeeder` + tùy chỉnh theo Family)
- [x] Backend: CRUD giao dịch tài chính (`decimal(15,2)`), đóng góp người trả (`transaction_contributors` không cộng trùng vào tổng thu/chi), soft-delete & hủy giao dịch
- [x] Backend: Tổng quan thu chi theo tháng/kỳ (loại trừ giao dịch đã hủy và soft-deleted)
- [x] Backend: Quản lý ngân sách theo danh mục (`family_budgets`) và cảnh báo vượt ngân sách
- [x] Backend: Mục tiêu tiết kiệm chung (`savings_goals`, không tự động sinh giao dịch tài chính)
- [x] Frontend: Tách riêng 4 trang tài chính Liquid Glass: Giao dịch (`/app/finance` — `FinancePage.tsx`), Ngân sách (`/app/finance/budgets` — `FinanceBudgetsPage.tsx`), Mục tiêu tiết kiệm (`/app/finance/goals` — `FinanceGoalsPage.tsx`), và Danh mục chi tiêu (`/app/finance/categories` — `FinanceCategoriesPage.tsx`)

---

## M05. Family Calendar (Lịch & Sự kiện)

- [x] Backend: CRUD sự kiện gia đình (`family_events`), người tham gia (`event_participants`)
- [x] Frontend: Giao diện lịch Liquid Glass (`CalendarPage.tsx`), tạo & xóa sự kiện trong Family

---

## M06. Family Tasks (Công việc gia đình)

- [x] Backend: CRUD công việc (`family_tasks`), phân công thành viên ACTIVE trong Family, chuyển trạng thái `TODO / IN_PROGRESS / COMPLETED / CANCELLED`, lọc & phân trang
- [x] Frontend: Danh sách công việc Liquid Glass (`TasksPage.tsx`), giao việc, bộ lọc theo trạng thái & tìm kiếm, tick hoàn thành trực tiếp

---

## M07 & M08. Memories, Albums & Media

- [x] Backend: CRUD ký ức (`memories`) với 4 phạm vi hiển thị bắt buộc: `PRIVATE` (chỉ người tạo, kể cả ADMIN/OWNER Family không được xem/sửa), `FAMILY`, `GENEALOGY`, `CUSTOM` (`memory_custom_viewers`) — có `MemoryServiceTest`
- [x] Backend: CRUD Album (`memory_albums`)
- [x] Backend: Upload & tải Media (`media_files`, `memory_media`) qua Signed URL ngắn hạn HMAC-SHA256 (`/api/memories/{memoryId}/media`, `/api/media/download/{mediaId}?exp=...&sig=...`, kiểm tra quyền truy cập ở Backend trước khi cấp URL, không trả storage key)
- [x] Frontend: Dòng thời gian ký ức & Album Liquid Glass (`MemoriesPage.tsx`, `/app/memories`), tạo/xóa ký ức, đính kèm ảnh/video & khung xem Lightbox kính lỏng, lọc theo quyền riêng tư, tạo Album

---

## M09. Genealogy (Cây Gia Phả)

- [x] Backend: Tạo Gia phả (chỉ người đại diện Family hợp lệ theo chính sách), ghi nhận riêng `created_by` và `owner_user_id`
- [x] Backend: CRUD hồ sơ người (`genealogy_persons`) — `EDITOR` chỉ thêm/sửa, không được xóa (P3)
- [x] Backend: Quản lý quan hệ cha-con có hướng (`genealogy_relationships` `PARENT`) và vợ-chồng theo cặp ID chuẩn hóa (`SPOUSE`), **chặn tự liên kết và chu trình huyết thống (BFS cycle prevention)** — có `GenealogyServiceTest`
- [x] Backend: Gộp hồ sơ trùng (`genealogy_person_merge_histories`, `POST /api/genealogies/{genealogyId}/persons/merge`) bảo toàn quan hệ, ghi chú và lịch sử gộp JSON; CRUD ghi chú (`genealogy_notes`)
- [x] Backend: Thùng rác Gia phả 30 ngày (`genealogy_trash_items`) & khôi phục bản ghi đã soft-delete (P8)
- [x] Frontend: Giao diện sơ đồ cây gia phả theo thế hệ có zoom, bấm xem chi tiết/ghi chú và gộp hồ sơ trùng (`GenealogyPage.tsx`, `/app/genealogy`)

---

## M10. Genealogy Governance (Liên kết Family & Biểu quyết)

- [x] Backend: Luồng yêu cầu & duyệt liên kết Family–Genealogy (`genealogy_link_requests`, `genealogy_families`, N–N với `relationship_label` theo P9, yêu cầu đang chờ `PENDING` không cấp quyền)
- [x] Backend: Phân quyền đại diện `ADMIN`, `EDITOR` (>=18 tuổi) và `VIEWER` (<18 tuổi)
- [x] Backend: Hệ thống biểu quyết (`genealogy_votes`, `genealogy_vote_electorates`, `genealogy_vote_ballots`): chốt snapshot cử tri bất biến khi mở phiếu (P10), mỗi Family tối đa 1 phiếu, ngắt kết nối đánh dấu `DISCONNECTED` (P4), đóng sớm khi kết quả không thể đảo ngược (P5), tự động chốt `auto_finalized` (P6)
- [x] Backend: Đổi đại diện đồng thuận 2 bên (`genealogy_representative_change_requests`, P2) & Scheduler nhắc kế nhiệm `OWNER Genealogy` ngày 75/85/90 và tự động chuyển giao sau 90 ngày (`GenealogySuccessionScheduler`, P7)
- [x] Dữ liệu mẫu (`DevSampleDataSeeder`): 4 tài khoản demo (`minh.nguyen@hometogether.vn`, `lan.tran@hometogether.vn`, `an.nguyen@hometogether.vn`, `hung.nguyen@hometogether.vn`, mật khẩu `Password123!`), 2 Gia đình, giao dịch/ngân sách/tiết kiệm, sự kiện, công việc, ký ức/album, gia phả 3 thế hệ 7 người + phiên biểu quyết mở + thông báo & nhật ký quản trị
- [x] Frontend: Bảng biểu quyết minh bạch & danh sách Family liên kết trong `GenealogyPage.tsx`

---

## M11 & M12. Notifications & Audit Log

- [x] Backend: Hệ thống thông báo trong ứng dụng (`notifications`: `GET /api/notifications`, `PATCH /api/notifications/{id}/read`, `POST /api/notifications/read-all`, cô lập theo `user_id`)
- [x] Backend: Ghi nhận & truy vấn `audit_logs` (`AuditService`, `GET /api/families/{familyId}/audit-logs`, `GET /api/genealogies/{genealogyId}/audit-logs`, chỉ `OWNER`/`ADMIN` trong đúng phạm vi được xem)
- [x] Frontend: Trung tâm thông báo (chuông thông báo Liquid Glass trên Topbar) & Nhật ký hoạt động quản trị trong `FamilyDetailPage.tsx`

---

## Quyết định nghiệp vụ đã chốt (2026-12-17 — theo `AGENTS.md` mục 9)

- [x] **P1:** Mỗi Family tối đa 1 `OWNER` và 1 `ADMIN` (có thể kiêm). `ADMIN` được mời/duyệt thành viên và nhường (`transfer`) quyền `ADMIN`, không bổ nhiệm thêm `ADMIN` mới.
- [x] **P2:** Không mặc định cha hay mẹ là đại diện; mặc định là người tạo Family / người được chỉ định trước. Đổi đại diện cần cả hai đồng thuận.
- [x] **P3:** `EDITOR` trong Gia phả chỉ thêm và sửa, không có quyền xóa (kể cả xóa mềm).
- [x] **P4:** Family ngắt kết nối khi biểu quyết đang mở: phiếu chưa bỏ không tính, phiếu đã bỏ giữ nguyên trong snapshot và ghi log `DISCONNECTED`.
- [x] **P5:** Branch vote chỉ đóng sớm khi kết quả không thể đảo ngược (`>50%` hoặc `100%` tổng snapshot); còn lại chờ đến deadline.
- [x] **P6:** Kết quả biểu quyết tự động chốt (`auto-finalize`) khi đóng, không cần `OWNER` bấm xác nhận.
- [x] **P7:** Kế nhiệm `OWNER Genealogy`: ngưỡng không hoạt động 90 ngày; gửi email nhắc ở ngày 75, 85, 90. Sau 90 ngày chuyển cho `ADMIN` lâu năm nhất hoặc mở biểu quyết các Family kết nối.
- [x] **P8:** Thùng rác lưu 30 ngày trước khi xóa vĩnh viễn. Người tạo, `ADMIN` hoặc `OWNER` được khôi phục theo đúng phạm vi dữ liệu.
- [x] **P9:** Quan hệ N–N Family ↔ Genealogy (không giới hạn cứng số lượng); mỗi liên kết gắn `relationship_label` và duyệt đồng thuận.
- [x] **P10:** Thay đổi thành viên khi biểu quyết đang mở không làm hỏng snapshot; danh sách cử tri cố định tại thời điểm mở biểu quyết.
- [x] **P11 (Username):** `users.username` duy nhất, chuẩn hóa chữ thường, không làm khóa chính, đổi tối đa 30 ngày/lần.
- [x] **P12 (3 phương thức mời):** Email (token 1 lần, 7 ngày), `@username` (khớp chính xác, chỉ hiện Avatar + Tên + `@username`, phải Accept), và Link/QR (có hạn, giới hạn lượt, thu hồi, bắt buộc `OWNER`/`ADMIN` duyệt).
