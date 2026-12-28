# HomeTogether

Nền tảng quản lý cuộc sống gia đình tích hợp 3 trụ cột cốt lõi: **Gia đình & Tài chính** (thu chi, ngân sách, mục tiêu tiết kiệm, lịch, công việc), **Ký ức gia đình** (ảnh/video, album, phân quyền riêng tư) và **Gia phả** (cây phả đồ nhiều thế hệ, liên kết N–N, biểu quyết minh bạch).

Hỗ trợ đầy đủ **4 ngôn ngữ** (`vi`, `en`, `ja`, `zh-CN`) và **Light / Dark Mode**.

---

## 1. Công nghệ sử dụng

- **Backend:** Java 21, Spring Boot 3.4, Spring Security, Spring Data JPA, JWT (Access/Refresh Rotation), Google OAuth 2.0 / OIDC, SMTP Mail (`spring-boot-starter-mail`), Cloudinary.
- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS 4, React Router, GSAP, Framer Motion, i18next, Lucide Icons.
- **Database & Hạ tầng:** MySQL 8.0.16+ (InnoDB, `utf8mb4`), Redis 7, Docker & Docker Compose, Nginx Reverse Proxy.

---

## 2. Yêu cầu môi trường

**Chạy trực tiếp trên máy (Local Dev):**
- JDK 21+
- Node.js 20+ & npm
- MySQL 8.0.16+

**Hoặc chạy bằng Docker:**
- Docker Desktop (hỗ trợ `docker compose`)

---

## 3. Cấu hình biến môi trường

Sao chép file mẫu `.env.example` thành `.env` ở thư mục gốc và điền thông tin phù hợp:

```bash
cp .env.example .env
```

*(Trên Windows PowerShell: `Copy-Item .env.example .env`)*

Các nhóm biến chính trong `.env`:
- **MySQL:** `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`
- **Backend & JWT:** `SERVER_PORT` (mặc định `8080`), `CORS_ALLOWED_ORIGINS` (`http://localhost:5173`), `JWT_SECRET` (tối thiểu 32 ký tự ngẫu nhiên)
- **Google Sign-In (tùy chọn):** `GOOGLE_CLIENT_ID`
- **SMTP Email — OTP & Nhắc lịch (tùy chọn):** `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` (với Gmail cần bật xác minh 2 bước và tạo App Password 16 ký tự), `MAIL_FROM`
- **Cloudinary — Upload ảnh/video (tùy chọn):** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

> Lưu ý: Không commit file `.env` lên Git.

---

## 4. Cách 1 — Chạy Local (Development)

### Bước 1: Khởi tạo Database MySQL

1. Tạo database `hometogether_db` với `utf8mb4`:

```sql
CREATE DATABASE IF NOT EXISTS hometogether_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;
```

2. Import schema gốc và toàn bộ file migration theo thứ tự:

```bash
mysql -u root -p hometogether_db < database/hometogether.sql
mysql -u root -p hometogether_db < database/migrations/001_policy_decisions_1_to_10.sql
mysql -u root -p hometogether_db < database/migrations/002_finance_transaction_receipt.sql
mysql -u root -p hometogether_db < database/migrations/002_username_and_invite_methods.sql
mysql -u root -p hometogether_db < database/migrations/003_user_phone_visibility.sql
mysql -u root -p hometogether_db < database/migrations/004_savings_goals_contributions_soft_delete.sql
mysql -u root -p hometogether_db < database/migrations/005_notification_email_preferences.sql
mysql -u root -p hometogether_db < database/migrations/006_user_birthday_privacy.sql
```

### Bước 2: Chạy Backend (Spring Boot — `:8080`)

**Windows (PowerShell):**
```powershell
cd backend
.\mvnw.cmd -B spring-boot:run
```

**macOS / Linux:**
```bash
cd backend
./mvnw -B spring-boot:run
```

Kiểm tra backend đã sẵn sàng: `http://localhost:8080/api/health`

### Bước 3: Chạy Frontend (Vite — `:5173`)

Mở terminal mới tại thư mục gốc:

```bash
cd frontend
npm install
npm run dev
```

Truy cập ứng dụng tại: **http://localhost:5173**

---

## 5. Cách 2 — Chạy bằng Docker Compose

Khởi chạy trọn bộ MySQL, Redis, Backend và Frontend (Nginx):

```bash
docker compose up -d --build
```

Sau khi container `hometogether-mysql` đã healthy, chạy các file migration (nếu khởi tạo lần đầu):

```bash
for f in database/migrations/*.sql; do
  docker exec -i hometogether-mysql mysql -u root -p"$DB_ROOT_PASSWORD" hometogether_db < "$f"
done
```

Truy cập ứng dụng qua Nginx tại: **http://localhost** (hoặc cổng cấu hình trong `APP_HTTP_PORT`).

Dừng toàn bộ container:
```bash
docker compose down
```

---

## 6. Lệnh kiểm thử & kiểm tra chất lượng

**Backend Unit Tests:**
```powershell
cd backend
.\mvnw.cmd -B test
```

**Frontend (i18n 4 ngôn ngữ, TypeScript, Build):**
```bash
cd frontend
npm run check:i18n
npm run typecheck
npm run build
```

---

## 7. Cấu trúc thư mục

```text
HomeTogether/
├── backend/              # Spring Boot 3.4 Modular Monolith (Auth, Family, Finance, Calendar, Tasks, Memories, Genealogy, Notifications)
├── frontend/             # React 19 + Vite + TypeScript + Tailwind CSS 4 (4 ngôn ngữ, Light/Dark Mode)
├── database/
│   ├── hometogether.sql  # Schema MySQL 8 gốc
│   └── migrations/       # Các file migration tăng dần (001 → 006)
├── infra/nginx/          # Cấu hình Reverse Proxy cho production
├── docs/                 # Tài liệu SRS, RBAC, ERD, DB Schema, Specs
├── docker-compose.yml    # Triển khai full-stack bằng Docker
└── .env.example          # Mẫu biến môi trường
```
