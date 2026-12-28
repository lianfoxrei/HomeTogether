# HomeTogether — Session Handoff

> Tài liệu này giúp AI hoặc lập trình viên tiếp nối ngay lập tức trong phiên làm việc mới mà không mất ngữ cảnh. Luôn đọc cùng với `docs/tasks.md` và `AGENTS.md`.

---

## 1. Trạng thái kiến trúc & hạ tầng hiện tại

- **Workspace:** `c:\Users\luyen\OneDrive\Máy tính\HocIT\HomeTogether`
- **Database:** MySQL 8 (`MySQL80`, port `3306`, DB `hometogether_db`) đã import đủ **45/45 bảng** từ `database/hometogether.sql`.
- **Backend (`backend/`):**
  - Java 21 + Spring Boot 3.4.3 + Spring Security + Spring Data JPA (`ddl-auto: validate`) + JJWT 0.12.6 + Swagger (`/swagger-ui.html`).
  - Khởi chạy cục bộ: `Set-Location backend; .\mvnw.cmd -B spring-boot:run` (port `8080`).
  - Cấu hình `.env` được nạp tự động qua `application.yml` (`spring.config.import`).
  - **Chính sách Token hiện tại (đã xác nhận & chạy thực):**
    - Access Token (JWT): **1 ngày** (`JWT_ACCESS_TTL_SECONDS=86400`)
    - Refresh Token mặc định: **3 ngày** (`JWT_REFRESH_TTL_SECONDS=259200`)
    - Refresh Token khi chọn Duy trì đăng nhập: **7 ngày** (`JWT_REMEMBER_ME_REFRESH_TTL_SECONDS=604800`)
  - **Google OAuth:** Đã cấu hình `GOOGLE_CLIENT_ID` trong `.env` (`GET /api/auth/config` trả `googleEnabled: true`).
- **Frontend (`frontend/`):**
  - React 19 + Vite 6 + TypeScript + Tailwind CSS 4 + GSAP + i18next (4 ngôn ngữ `vi`, `en`, `ja`, `zh-CN`) + Lucide Icons.
  - Khởi chạy cục bộ: `Set-Location frontend; npm run dev -- --port 5173 --strictPort` (port `5173`).
  - **Đã loại bỏ hoàn toàn Three.js / R3F / Drei / WebGL** (cả npm packages, thư mục `components/three/`, và 7 skill `threejs-*`). Toàn bộ hình ảnh đã nén sang `.webp`.

---

## 2. Những gì vừa hoàn thành gần nhất

1. **Hoàn thành 100% toàn bộ 8 Spec (`SPEC-01 → SPEC-08`) + Dữ liệu mẫu thực tế (`DevSampleDataSeeder`):**
   - **SPEC-01:** Bổ sung `IpGeolocationService` (fallback `UNKNOWN` an toàn khi IP nội bộ/offline, không chặn đăng nhập).
   - **SPEC-06:** Bổ sung `MediaStorageService` + `MediaController` upload/tải ảnh & video bằng **HMAC-SHA256 Signed URL ngắn hạn (5 phút)** + khung xem Lightbox kính lỏng trong `MemoriesPage.tsx`.
   - **SPEC-07:** Bổ sung ghi chú hồ sơ (`genealogy_notes`), gộp hồ sơ trùng (`genealogy_person_merge_histories`), đổi đại diện đồng thuận 2 bên (`genealogy_representative_change_requests` — P2), `GenealogySuccessionScheduler` nhắc kế nhiệm 75/85/90 ngày (P7), và sơ đồ cây theo thế hệ có zoom + Person Inspector Drawer trong `GenealogyPage.tsx`.
   - **Dữ liệu mẫu (`DevSampleDataSeeder`):** Tự động nạp 4 tài khoản (`minh.nguyen@hometogether.vn`, `lan.tran@hometogether.vn`, `an.nguyen@hometogether.vn`, `hung.nguyen@hometogether.vn`, mật khẩu `Password123!`), 2 Gia đình, 6 giao dịch thu/chi, 3 ngân sách, 2 mục tiêu tiết kiệm, 3 sự kiện, 3 công việc, 2 album, 3 ký ức, gia phả 3 thế hệ (7 thành viên + ghi chú + phiên biểu quyết mở), thông báo & nhật ký hoạt động.
2. **Kiểm chứng thực tế:** `.\mvnw.cmd -B test` **57/57 pass**, Spring Boot `ddl-auto: validate` + `DevSampleDataSeeder` chạy thành công trên `:8080`, test API đăng nhập `minh.nguyen@hometogether.vn` trả dữ liệu thực (`FAMILIES=1 MEMORIES=3 GENEALOGIES=1`), `npm run typecheck && npm run build` thành công (`exit code 0`).

---

## 3. Việc đang dang dở & Bước tiếp theo khuyến nghị

- **100% các Spec (`SPEC-01 → SPEC-08`), dữ liệu mẫu (`DevSampleDataSeeder`), Cloudinary Media Signed URL, SMTP OTP, và Docker Production (`docker-compose.yml` + `backend/Dockerfile` + `frontend/Dockerfile` + `infra/nginx/default.conf`) đã hoàn thành.**
- Sẵn sàng kiểm thử người dùng (UAT) hoặc triển khai production.

---

## 4. Lưu ý quan trọng khi tiếp tục

- **Không thêm lại Three.js / WebGL** trừ khi người dùng yêu cầu rõ.
- **Chuẩn Liquid Glass cho toàn bộ `/app/*` (`AGENTS.md` mục 11):** Nền chiều sâu nhẹ, Sidebar/Topbar/Card/Modal/Drawer/Dropdown kính mờ (`backdrop-filter: blur`), viền sáng `1px`, bóng nhiều lớp, token riêng cho Light/Dark Mode, `tabular-nums` cho số liệu, toast góc màn hình gọn, 4 ngôn ngữ (`vi`, `en`, `ja`, `zh-CN`).
- **Không hiển thị thuật ngữ kỹ thuật** (TTL 3 ngày/7 ngày, `decimal(15,2)`, JWT...) trong văn bản giao diện người dùng cuối.
- **Không tự ý suy diễn 9 quyết định nghiệp vụ mở** trong `AGENTS.md` mục 9 (cần hỏi người dùng xác nhận trước khi code các luồng quản trị nâng cao của Family/Genealogy).
- Trước khi kết thúc mỗi nhiệm vụ: chạy `npm run typecheck` + `npm run build` (Frontend) hoặc `.\mvnw.cmd test-compile` (Backend), kiểm chứng thực tế, rồi đánh dấu `[x]` trong `docs/tasks.md` và cập nhật `docs/handoff.md`.
