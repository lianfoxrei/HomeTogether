# HOMETOGETHER
## SOFTWARE REQUIREMENTS SPECIFICATION (SRS) & DATABASE DESIGN

**Tên dự án:** HomeTogether – Hệ sinh thái quản lý cuộc sống gia đình  
**Phiên bản tài liệu:** 1.0  
**Cơ sở dữ liệu định hướng:** MySQL 8.0+  
**Kiến trúc định hướng:** Modular Monolith, có thể tách thành Microservices khi cần  
**Ngôn ngữ:** Tiếng Việt

---

# PHẦN I. TỔNG QUAN DỰ ÁN

## 1. Giới thiệu

HomeTogether là nền tảng hỗ trợ các thành viên trong gia đình quản lý cuộc sống chung, lưu giữ ký ức và xây dựng cây gia phả qua nhiều thế hệ.

Hệ thống tập trung vào ba trụ cột:

1. **Quản lý cuộc sống gia đình:** Quản lý thành viên, thu chi, ngân sách, mục tiêu tiết kiệm, lịch và công việc chung.
2. **Lưu giữ ký ức:** Lưu trữ hình ảnh, video, câu chuyện và những dấu mốc quan trọng trong cuộc đời.
3. **Gia phả:** Xây dựng cây gia phả, quản lý quan hệ huyết thống, liên kết nhiều gia đình và lưu giữ thông tin tổ tiên.

Một tài khoản người dùng có thể tham gia nhiều Family và nhiều Gia phả. Ví dụ, một người có thể tham gia Family bên mình và Family bên vợ/chồng, đồng thời có quyền truy cập vào những cây Gia phả tương ứng.

## 2. Mục tiêu

- Tập trung thông tin và hoạt động chung của gia đình trên một nền tảng.
- Minh bạch hóa tình hình thu chi và ngân sách gia đình.
- Hỗ trợ các thành viên phối hợp trong sinh hoạt hằng ngày.
- Lưu giữ những câu chuyện, hình ảnh và ký ức cho các thế hệ sau.
- Xây dựng cây gia phả có khả năng liên kết nhiều Family.
- Đảm bảo dữ liệu được bảo vệ theo vai trò và phạm vi chia sẻ.
- Có cơ chế biểu quyết cho những thao tác ảnh hưởng lớn đến Gia phả.

## 3. Phạm vi sản phẩm

### 3.1. Phân hệ chính

| Mã | Phân hệ | Mô tả |
|---|---|---|
| M01 | Authentication | Đăng ký, đăng nhập bằng Email/Mật khẩu hoặc Google, xác thực tài khoản, quên mật khẩu, quản lý phiên đăng nhập, thiết bị và lịch sử truy cập |
| M02 | User Profile | Hồ sơ và thông tin cá nhân |
| M03 | Family Management | Tạo và quản lý gia đình |
| M04 | Family Finance | Thu chi, ngân sách, mục tiêu tiết kiệm |
| M05 | Family Calendar | Lịch và sự kiện gia đình |
| M06 | Family Tasks | Phân công và theo dõi công việc |
| M07 | Memories | Lưu giữ ký ức và câu chuyện |
| M08 | Albums & Media | Album ảnh, video và tệp đính kèm |
| M09 | Genealogy | Cây gia phả và quan hệ tổ tiên |
| M10 | Genealogy Governance | Liên kết Family, phân quyền và biểu quyết |
| M11 | Notifications | Thông báo trong hệ thống |
| M12 | Audit Log | Lịch sử thao tác quan trọng |

### 3.2. Chức năng mở rộng

Các chức năng sau được định hướng phát triển sau phiên bản đầu:

- Quản lý tài sản gia đình.
- Quản lý giấy tờ và tài liệu gia đình.
- Digital Legacy – quản lý di sản số.
- Xuất cây gia phả và báo cáo.
- Tìm kiếm thông minh và hỗ trợ AI.
- Báo cáo thống kê nâng cao.
- Chia sẻ dữ liệu với những người ngoài Family theo quyền được cấp.

Không nên đưa tất cả chức năng mở rộng vào MVP. Nếu triển khai đồng thời, khối lượng công việc sẽ vượt xa một phiên bản đầu có thể kiểm thử tốt.

## 4. Đối tượng sử dụng

| Đối tượng | Nhu cầu |
|---|---|
| Bố/mẹ | Quản lý gia đình, tài chính, lịch và đại diện Family |
| Ông/bà | Xem gia phả, lưu giữ ký ức, chia sẻ câu chuyện |
| Con cái | Theo dõi hoạt động, xem ký ức và tham gia công việc |
| Thành viên trưởng thành | Quản lý thông tin, đóng góp nội dung và chỉnh sửa Gia phả khi đủ quyền |
| Người thân thuộc Family khác | Liên kết Family và cùng xây dựng Gia phả |

---

# PHẦN II. CÁC TÁC NHÂN VÀ PHÂN QUYỀN

## 5. Tài khoản người dùng

Một người dùng có một tài khoản duy nhất trong hệ thống (`users`).

Một tài khoản có thể:
- Tham gia nhiều Family.
- Tham gia nhiều Gia phả.
- Có vai trò khác nhau ở từng Family.
- Có quyền khác nhau ở từng Gia phả.
- Tạo ký ức và quyết định phạm vi chia sẻ riêng cho từng nội dung.
- Đăng nhập đồng thời trên nhiều thiết bị và tự quản lý các phiên đăng nhập, lịch sử truy cập cũng như liên kết Google của riêng mình.

Không được sử dụng một vai trò toàn hệ thống để thay thế quyền trong Family hoặc Gia phả. Ngược lại, vai trò quản trị trong Family hoặc Gia phả không bao giờ cấp quyền xem hoặc can thiệp dữ liệu bảo mật tài khoản (phiên đăng nhập, thiết bị, IP, vị trí, lịch sử đăng nhập) của người dùng khác.

### 5.1. Đăng ký bằng Email và mật khẩu

- **Đầu vào:** `email` (chuẩn hóa lowercase, trim khoảng trắng), `password`, `full_name`.
- **Kiểm tra trùng lặp:** kiểm tra email đã tồn tại trong `users` (bao gồm chính sách xử lý tài khoản `DELETED` hoặc chưa xác minh). Tránh tiết lộ trực tiếp trạng thái tài khoản nếu cấu hình chống dò tìm tài khoản (account enumeration) được bật.
- **Độ mạnh mật khẩu:** tối thiểu 8 ký tự (khuyến nghị tối đa 128 ký tự), gồm ít nhất chữ hoa, chữ thường, chữ số và ký tự đặc biệt; từ chối mật khẩu phổ biến dễ đoán.
- **Băm mật khẩu:** băm một chiều bằng **BCrypt** (triển khai hiện tại: `BCryptPasswordEncoder` với **cost factor = 12**, salt ngẫu nhiên riêng cho từng mật khẩu) hoặc Argon2id trước khi lưu vào `users.password_hash`; tuyệt đối không lưu mật khẩu dạng văn bản thuần, không dùng mã hóa hai chiều (AES/DES) hay hàm băm nhanh (MD5/SHA-1/SHA-256) cho mật khẩu.
- **Xác minh email:**
  - Sau khi đăng ký, hệ thống tạo bản ghi trong `email_verification_tokens` (mã OTP 6 chữ số hoặc liên kết xác minh ngẫu nhiên ≥ 256-bit), chỉ lưu `token_hash` (SHA-256) kèm thời hạn `expires_at` (mặc định 15 phút cho OTP hoặc 24 giờ cho liên kết).
  - Hỗ trợ gửi lại email xác minh (`resend-verification`) với cooldown (ví dụ 60 giây/lần) và giới hạn số lần gửi/ngày để chống spam.
  - Giới hạn số lần nhập sai mã xác minh (ví dụ tối đa 5 lần/token); vượt ngưỡng phải vô hiệu hóa token và yêu cầu cấp mã mới.
  - Khi xác minh thành công: cập nhật `users.email_verified_at` và `email_verification_tokens.used_at` trong cùng transaction; token không thể tái sử dụng.

### 5.2. Đăng nhập bằng Email và mật khẩu

- **Xác thực:** tìm tài khoản theo email chuẩn hóa, kiểm tra `password_hash` tồn tại (tài khoản OAuth-only chưa có mật khẩu phải bị từ chối đăng nhập bằng mật khẩu) và đối chiếu mật khẩu bằng BCrypt/Argon2.
- **Kiểm tra trạng thái tài khoản:**
  - `ACTIVE`: cho phép tiếp tục nếu đã thỏa điều kiện xác minh email theo chính sách hệ thống và không đang bị khóa tạm thời (`locked_until > now()`).
  - `LOCKED` hoặc `DELETED`: từ chối đăng nhập và ghi `login_history` với `outcome = 'BLOCKED'`.
- **Chống dò mật khẩu (Brute-force protection):**
  - Đếm số lần đăng nhập sai liên tiếp (`users.failed_login_attempts`) kết hợp rate limit theo IP.
  - Khi vượt ngưỡng (ví dụ 5 lần sai liên tiếp trong 15 phút), thiết lập `users.locked_until` để khóa tạm thời (ví dụ 15 phút), ghi `login_history` với `outcome = 'BLOCKED'`, `failure_reason = 'ACCOUNT_TEMP_LOCKED'` và gửi thông báo cảnh báo bất thường.
  - Khi đăng nhập thành công: reset `failed_login_attempts = 0` và `locked_until = NULL`.
- **Thông báo lỗi an toàn:** khi sai email hoặc sai mật khẩu, chỉ trả thông báo chung (ví dụ *"Email hoặc mật khẩu không chính xác"*), không tiết lộ email có tồn tại trong hệ thống hay không.
- **Ghi nhận lịch sử:** mọi lần đăng nhập (thành công `SUCCESS`, thất bại `FAILED`, bị chặn `BLOCKED`) đều phải ghi một bản ghi `login_history`.

### 5.3. Đăng nhập và đăng ký bằng Google (OAuth 2.0 / OpenID Connect)

- **Xác thực ở Backend:** Frontend gửi Google ID Token (hoặc Authorization Code theo luồng OIDC) về Backend. Backend bắt buộc xác minh chữ ký số (JWKS của Google), `iss` (`https://accounts.google.com` hoặc `accounts.google.com`), `aud` (khớp Google Client ID của ứng dụng), `exp` (chưa hết hạn), và `nonce` (khi áp dụng). Không tin cậy bất kỳ trường `email`, `name`, `avatar` nào do frontend tự gửi ngoài token đã xác minh.
- **Định danh ổn định:** sử dụng claim `sub` của Google lưu tại `auth_identities.provider_subject` với `provider = 'GOOGLE'`. Không dùng email làm khóa định danh nhà cung cấp.
- **Các kịch bản xử lý:**
  1. Đã có bản ghi `(GOOGLE, sub)` trong `auth_identities` → đăng nhập vào `user_id` tương ứng (sau khi kiểm tra `users.status = 'ACTIVE'`).
  2. Chưa có `(GOOGLE, sub)` và email Google chưa tồn tại trong `users` → tạo mới tài khoản `users` (`password_hash = NULL`, `email_verified_at = now()` nếu Google xác nhận `email_verified = true`) và tạo bản ghi `auth_identities` trong cùng transaction.
  3. Chưa có `(GOOGLE, sub)` nhưng email Google trùng với một tài khoản `users` đã tồn tại → **không tự động gộp/liên kết tài khoản**. Trả mã lỗi có cấu trúc yêu cầu người dùng đăng nhập bằng phương thức hiện có (Email/Mật khẩu) rồi chủ động liên kết Google trong phần Cài đặt bảo mật tài khoản.
- **Liên kết và hủy liên kết Google:**
  - Người dùng đã đăng nhập có thể liên kết tài khoản Google qua `POST /api/auth/google/link` (Backend xác minh ID Token, kiểm tra `(GOOGLE, sub)` chưa gắn với tài khoản khác).
  - Người dùng có thể hủy liên kết qua `DELETE /api/auth/google/unlink`. Nếu tài khoản chưa có `password_hash` (Google là phương thức đăng nhập duy nhất), hệ thống **từ chối hủy liên kết** và yêu cầu thiết lập mật khẩu trước.
- **Không lưu token thừa:** không lưu Google access token hoặc refresh token vì hệ thống chỉ dùng Google cho xác thực danh tính (OIDC).

### 5.4. Quên mật khẩu và đổi mật khẩu

- **Quên mật khẩu (`forgot-password`):**
  - Người dùng nhập email; hệ thống luôn trả phản hồi chung (*"Nếu email tồn tại, hướng dẫn đặt lại mật khẩu đã được gửi"*) để chống dò tài khoản.
  - Áp dụng rate limit theo email và IP.
  - Tạo token ngẫu nhiên ≥ 256-bit dùng một lần, lưu giá trị băm SHA-256 vào `password_reset_tokens.token_hash` với thời hạn ngắn (mặc định 15–30 phút); vô hiệu hóa các token đặt lại mật khẩu chưa dùng trước đó của cùng user.
- **Đặt lại mật khẩu (`reset-password`):**
  - Kiểm tra `token_hash` tồn tại, `used_at IS NULL`, `expires_at > now()`.
  - Kiểm tra độ mạnh mật khẩu mới, cập nhật `users.password_hash`, đặt `password_reset_tokens.used_at = now()`, reset `failed_login_attempts = 0` và `locked_until = NULL`.
  - Mặc định thu hồi toàn bộ phiên đăng nhập đang hoạt động (`user_sessions.revoked_at = now()`, `revoked_reason = 'PASSWORD_RESET'`) để đảm bảo an toàn; ghi `audit_logs`.
- **Đổi mật khẩu khi đang đăng nhập (`change-password`):**
  - Yêu cầu xác thực phiên hiện tại và nhập mật khẩu cũ (nếu tài khoản đã có mật khẩu; với tài khoản Google-only đang thiết lập mật khẩu lần đầu thì không cần mật khẩu cũ nhưng có thể yêu cầu xác thực lại gần đây).
  - Cho phép người dùng tùy chọn (`revoke_other_sessions = true`, khuyến nghị mặc định `true`) để đăng xuất toàn bộ thiết bị khác sau khi đổi mật khẩu, chỉ giữ lại phiên hiện tại.

### 5.5. Quản lý phiên, thiết bị và thông báo đăng nhập bất thường

- **Đa thiết bị & quản lý phiên:**
  - Một tài khoản được phép đăng nhập đồng thời trên nhiều thiết bị; mỗi lần đăng nhập thành công tạo một bản ghi riêng trong `user_sessions` gắn với `token_family_id` và `refresh_token_hash`.
  - Người dùng xem danh sách thiết bị đang đăng nhập (tên thiết bị, loại thiết bị, trình duyệt + phiên bản, hệ điều hành + phiên bản, vị trí gần đúng, thời điểm hoạt động gần nhất) với cờ `is_current` đánh dấu thiết bị hiện tại.
  - Hỗ trợ đăng xuất thiết bị hiện tại (`logout`), đăng xuất từ xa một thiết bị cụ thể (`DELETE /api/users/me/sessions/{sessionId}`) và đăng xuất toàn bộ thiết bị khác (`logout-all`).
  - Khi đăng xuất/thu hồi, cập nhật `logged_out_at` (nếu tự đăng xuất) và `revoked_at` + `revoked_reason`; Refresh Token tương ứng lập tức mất hiệu lực; lịch sử `login_history` vẫn được giữ nguyên.
- **Cơ chế phát hiện và thông báo đăng nhập bất thường:**
  - Hệ thống tạo thông báo (`notifications`, và gửi email cảnh báo nếu được cấu hình) khi phát hiện:
    1. Đăng nhập thành công từ **thiết bị mới** (chưa từng xuất hiện trong lịch sử thành công của user).
    2. Đăng nhập thành công từ **quốc gia hoặc khu vực địa lý khác thường** so với các lần đăng nhập gần đây.
    3. Có **nhiều lần đăng nhập thất bại liên tiếp** dẫn tới khóa tạm thời hoặc cảnh báo brute-force.
    4. Phát hiện **tái sử dụng Refresh Token** đã bị xoay vòng (`TOKEN_REUSE_DETECTED`) hoặc hoạt động đăng nhập đáng ngờ khác.
  - **Nội dung thông báo bắt buộc gồm:** thời điểm đăng nhập (hiển thị theo múi giờ người dùng), tên thiết bị, loại thiết bị, vị trí gần đúng (kèm ghi chú ước lượng từ IP nếu nguồn là `IP_GEOLOCATION`), phương thức đăng nhập (`PASSWORD`/`GOOGLE`), và hành động nhanh cho phép người dùng mở màn hình quản lý thiết bị để thu hồi phiên hoặc đổi mật khẩu.
  - **Nguyên tắc chống khóa nhầm:** **không tự động khóa tài khoản** chỉ vì IP hoặc vị trí thay đổi thông thường (ví dụ di chuyển, dùng 4G/5G hoặc VPN); chỉ ghi nhận dấu hiệu bất thường (`is_suspicious = true`) và gửi cảnh báo cho người dùng tự kiểm tra.

### 5.6. Các màn hình giao diện phân hệ Authentication

Phân hệ Authentication cung cấp các màn hình tối thiểu sau:

| Mã | Màn hình | Chức năng chính |
|---|---|---|
| UI-AUTH-01 | Trang đăng ký | Nhập họ tên, email, mật khẩu (hiển thị chỉ báo độ mạnh), nút đăng ký bằng Google |
| UI-AUTH-02 | Trang xác minh email | Nhập mã OTP hoặc xử lý liên kết xác minh, nút gửi lại mã kèm bộ đếm cooldown |
| UI-AUTH-03 | Trang đăng nhập | Đăng nhập Email/Mật khẩu, nút **Đăng nhập bằng Google**, liên kết Quên mật khẩu, hiển thị lỗi an toàn |
| UI-AUTH-04 | Trang quên & đặt lại mật khẩu | Gửi yêu cầu đặt lại mật khẩu qua email; form nhập mật khẩu mới từ liên kết hợp lệ |
| UI-AUTH-05 | Cài đặt bảo mật tài khoản | Đổi/thiết lập mật khẩu (có tùy chọn đăng xuất thiết bị khác), trạng thái xác minh email, liên kết/hủy liên kết tài khoản Google |
| UI-AUTH-06 | Danh sách thiết bị đã đăng nhập | Liệt kê các phiên đang hoạt động: tên thiết bị, loại thiết bị, trình duyệt, hệ điều hành, vị trí gần đúng, thời điểm hoạt động gần nhất; **gắn nhãn "Thiết bị này"** cho phiên hiện tại; nút **Đăng xuất** từng thiết bị và **Đăng xuất tất cả thiết bị khác** |
| UI-AUTH-07 | Lịch sử đăng nhập & Chi tiết lần đăng nhập | Danh sách phân trang các lần đăng nhập (`SUCCESS`, `FAILED`, `BLOCKED`), bộ lọc theo trạng thái/phương thức; modal/trang chi tiết hiển thị thời gian, thiết bị, IP, vị trí gần đúng (và nguồn `IP_GEOLOCATION`/`GPS`/`UNKNOWN`), phương thức và lý do thất bại/bị chặn nếu có |

**Nguyên tắc hiển thị bảo mật:**
- Luôn làm rõ nhãn *"Vị trí ước lượng theo IP"* khi `location_source = 'IP_GEOLOCATION'`.
- Không công khai bất kỳ thông tin đăng nhập, thiết bị, IP hay vị trí nào của người dùng sang không gian Family hoặc Gia phả.

## 6. Phân quyền Family

### 6.1. Các vai trò

| Vai trò | Mô tả |
|---|---|
| OWNER | Người tạo Family, chịu trách nhiệm sở hữu và quản lý không gian Family |
| ADMIN | Người được giao quản lý Family, thường là bố hoặc mẹ |
| MEMBER | Thành viên thông thường |
| VIEWER | Thành viên chỉ có quyền xem |

### 6.2. Bảng quyền Family

| Chức năng | OWNER | ADMIN | MEMBER | VIEWER |
|---|---:|---:|---:|---:|
| Xem thông tin Family | Có | Có | Có | Có |
| Xem thành viên | Có | Có | Có | Có |
| Mời thành viên | Có | Theo quyền được cấp | Không | Không |
| Duyệt thành viên | Có | Theo quyền được cấp | Không | Không |
| Thay đổi vai trò | Có | Theo quyền được cấp | Không | Không |
| Chuyển OWNER | Có | Không | Không | Không |
| Giải tán Family | Có | Không | Không | Không |
| Quản lý ngân sách | Có | Có | Không | Không |
| Quản lý danh mục chung | Có | Có | Không | Không |
| Xem giao dịch | Có | Có | Có | Có |
| Tạo giao dịch | Có | Có | Có | Không |
| Sửa giao dịch của mình | Có | Có | Có | Không |
| Xóa giao dịch của mình | Có | Có | Có | Không |
| Sửa giao dịch người khác | Có | Có | Không | Không |
| Xóa giao dịch người khác | Có | Có | Không | Không |

**Lưu ý:** Các thao tác mời, duyệt, thay đổi vai trò của ADMIN cần được kiểm soát bằng quyền quản lý thành viên cụ thể. Không nên mặc định ADMIN được chuyển OWNER hoặc giải tán Family.

### 6.3. Quy tắc OWNER Family

- Người tạo Family mặc định là OWNER.
- OWNER quản lý vòng đời Family.
- OWNER có thể chuyển quyền OWNER cho thành viên phù hợp.
- OWNER phải chuyển quyền trước khi rời Family.
- Nếu OWNER muốn giải tán Family, phải xác nhận hai bước.
- Bước xác nhận cuối yêu cầu nhập chính xác tên Family.

### 6.4. Quy tắc ADMIN Family

- ADMIN hỗ trợ quản lý và vận hành Family.
- ADMIN được quản lý ngân sách, danh mục chung và giao dịch.
- ADMIN không được tự ý chuyển quyền OWNER.
- ADMIN không được giải tán Family.
- Nếu là ADMIN duy nhất, phải chuyển vai trò hoặc bổ nhiệm người thay thế trước khi rời Family.

### 6.5. Quy tắc MEMBER và VIEWER

MEMBER:
- Xem dữ liệu chung.
- Tạo giao dịch.
- Sửa hoặc xóa giao dịch do mình tạo.

VIEWER:
- Chỉ xem dữ liệu chung.
- Không tạo, sửa hoặc xóa giao dịch.

### 6.6. Rời Family

Khi thành viên rời Family:
- Tài khoản vẫn tồn tại.
- Dữ liệu giao dịch đã tạo được giữ nguyên.
- Không ảnh hưởng đến Family khác.
- Không tự động xóa dữ liệu Gia phả.
- Ký ức đã chia sẻ trong Family tiếp tục được giữ lại theo chính sách quyền riêng tư.

---

# PHẦN III. PHÂN HỆ QUẢN LÝ GIA ĐÌNH

## 7. Quản lý Family

### 7.1. Tạo Family

Điều kiện:
- Người dùng đã đăng nhập.
- Chưa bị khóa hoặc vô hiệu hóa tài khoản.

Khi tạo:
1. Người dùng nhập tên Family.
2. Nhập mô tả và ảnh đại diện nếu có.
3. Hệ thống tạo Family.
4. Người tạo được gán vai trò OWNER.
5. Hệ thống tạo bản ghi thành viên tương ứng.

### 7.2. Quản lý thành viên

Các chức năng:
- Mời thành viên bằng email hoặc liên kết mời.
- Chấp nhận hoặc từ chối lời mời.
- Theo dõi trạng thái lời mời.
- Thay đổi vai trò.
- Xóa thành viên.
- Thành viên tự rời Family.

Trạng thái lời mời:
- PENDING
- ACCEPTED
- REJECTED
- EXPIRED
- REVOKED

Không cho phép một người có nhiều bản ghi thành viên đang hoạt động trong cùng Family.

### 7.3. Xóa hoặc giải tán Family

Chỉ OWNER được giải tán Family.

Khi giải tán:
- Family chuyển sang trạng thái đã giải tán.
- Thành viên không còn truy cập Family.
- Dữ liệu giao dịch và lịch sử được giữ theo chính sách lưu trữ.
- Không xóa tài khoản.
- Không xóa Family khác.
- Không xóa cây Gia phả đã liên kết.
- Không xóa ký ức cá nhân độc lập.

Nên sử dụng Soft Delete thay vì xóa vật lý trực tiếp.

---

## 8. Quản lý tài chính gia đình

### 8.1. Mục tiêu

Phân hệ tài chính chỉ tập trung vào quản lý thu chi và ngân sách chung của Family.

Không phát triển thành hệ thống kế toán hoặc quản lý quỹ phức tạp.

Các khu vực:
1. Danh mục.
2. Giao dịch.
3. Ngân sách.
4. Mục tiêu tiết kiệm.

### 8.2. Danh mục

Hai loại danh mục:

- INCOME: Danh mục thu nhập.
- EXPENSE: Danh mục chi tiêu.

Ví dụ:

| Loại | Danh mục |
|---|---|
| INCOME | Lương, thưởng, thu nhập khác |
| EXPENSE | Ăn uống, điện nước, học tập, y tế, mua sắm |

Danh mục có thể là:
- SYSTEM: Danh mục hệ thống.
- CUSTOM: Danh mục do Family tạo.

OWNER và ADMIN được quản lý danh mục chung.

### 8.3. Giao dịch

Mỗi giao dịch có:
- Loại giao dịch.
- Số tiền.
- Danh mục.
- Nội dung.
- Ngày giao dịch.
- Người tạo.
- Người chi trả hoặc đóng góp nếu có.
- Ghi chú.
- Thời gian tạo và cập nhật.

Hai loại giao dịch:

| Loại | Ý nghĩa |
|---|---|
| INCOME | Tiền thực tế được ghi nhận là thu nhập của Family |
| EXPENSE | Khoản tiền thực tế được ghi nhận là chi tiêu của Family |

Tất cả giao dịch trong Family được công khai cho thành viên, bao gồm VIEWER.

### 8.4. Đóng góp

Đóng góp không phải là một hệ thống quỹ riêng.

Ví dụ:
- Bố đóng góp 2 triệu.
- Mẹ đóng góp 1 triệu.
- Con đóng góp 500 nghìn.

Hệ thống có thể lưu người đóng góp và số tiền đóng góp như thông tin bổ sung của giao dịch.

Nếu khoản đóng góp được đưa vào tổng thu của Family thì phải tạo hoặc ghi nhận một giao dịch INCOME tương ứng. Không được cộng cùng một khoản tiền hai lần.

### 8.5. Ngân sách

Ngân sách có:
- Tên ngân sách.
- Danh mục áp dụng.
- Hạn mức.
- Thời gian bắt đầu.
- Thời gian kết thúc.
- Trạng thái.

Công thức:

`Đã chi = Tổng EXPENSE hợp lệ thuộc phạm vi ngân sách`

`Còn lại = Hạn mức - Đã chi`

`Tỷ lệ sử dụng = Đã chi / Hạn mức × 100%`

Hệ thống cảnh báo khi:
- Đạt ngưỡng cảnh báo.
- Vượt hạn mức.
- Ngân sách sắp kết thúc.

Không cộng các giao dịch đã xóa hoặc đã hủy vào số tiền đã chi.

### 8.6. Mục tiêu tiết kiệm

Mục tiêu có:
- Tên mục tiêu.
- Số tiền mục tiêu.
- Số tiền hiện tại.
- Ngày bắt đầu.
- Ngày dự kiến hoàn thành.
- Trạng thái.

Mục tiêu tiết kiệm chỉ là công cụ theo dõi tiến độ.

**Không tự động tạo giao dịch INCOME hoặc EXPENSE khi người dùng cập nhật tiến độ tiết kiệm.**

Nếu người dùng muốn ghi nhận khoản tiền thực sự được chuyển vào hoặc rút ra, họ phải tạo giao dịch tương ứng.

---

## 9. Lịch và sự kiện gia đình

### 9.1. Mục tiêu

Giúp các thành viên theo dõi hoạt động chung và những dịp quan trọng.

### 9.2. Chức năng

- Xem lịch theo ngày, tuần, tháng.
- Tạo sự kiện.
- Chỉnh sửa sự kiện.
- Xóa sự kiện.
- Mời thành viên tham gia.
- Ghi nhận địa điểm và mô tả.
- Thiết lập nhắc nhở.

Ví dụ:
- Sinh nhật.
- Đám cưới.
- Giỗ.
- Du lịch.
- Họp mặt gia đình.
- Khám sức khỏe.
- Tảo mộ.

Sự kiện Family và sự kiện Gia phả là hai phạm vi khác nhau.

Một sự kiện có thể được tham chiếu hoặc chia sẻ sang Gia phả nếu người dùng có quyền phù hợp, nhưng không tự động trở thành sự kiện Gia phả.

---

## 10. Công việc gia đình

### 10.1. Chức năng

- Tạo công việc.
- Giao việc cho thành viên.
- Thiết lập hạn hoàn thành.
- Theo dõi trạng thái.
- Đánh dấu hoàn thành.
- Ghi chú công việc.

### 10.2. Trạng thái

- TODO
- IN_PROGRESS
- COMPLETED
- CANCELLED

Ví dụ:
- Dọn dẹp nhà cửa.
- Mua thực phẩm.
- Đổ rác.
- Sửa chữa đồ dùng.
- Chuẩn bị bữa ăn.

Không nên tạo hệ thống quản lý công việc quá phức tạp trong phiên bản đầu.

---

# PHẦN IV. PHÂN HỆ KÝ ỨC

## 11. Tổng quan

Ký ức là nơi người dùng lưu giữ:
- Ảnh.
- Video.
- Câu chuyện.
- Những dấu mốc cuộc đời.
- Kỷ niệm của gia đình.
- Nội dung muốn truyền lại cho thế hệ sau.

Ký ức có thể được chia sẻ theo nhiều phạm vi.

## 12. Quyền riêng tư của ký ức

Hệ thống hỗ trợ bốn chế độ:

| Chế độ | Người được xem | Người được quản lý |
|---|---|---|
| PRIVATE | Chỉ người tạo | Người tạo |
| FAMILY | Thành viên Family | Người tạo |
| GENEALOGY | Thành viên Gia phả có quyền truy cập | Người tạo và ADMIN Gia phả |
| CUSTOM | Những người được chọn | Người tạo |

### 12.1. PRIVATE

- Chỉ người tạo xem.
- Chỉ người tạo sửa.
- Chỉ người tạo xóa.
- OWNER/ADMIN Family không được truy cập.
- ADMIN Gia phả không được truy cập.

### 12.2. FAMILY

- Thành viên Family được xem.
- Chỉ người tạo được sửa, xóa, ẩn hoặc thu hồi.
- OWNER/ADMIN Family không được can thiệp nội dung của người khác.
- Khi tác giả rời Family, nội dung đã chia sẻ vẫn được giữ lại.
- Thành viên còn lại vẫn xem được.
- Tác giả giữ quyền quản lý nội dung do mình tạo theo chính sách truy cập tài khoản.

### 12.3. GENEALOGY

- Thành viên Gia phả có quyền truy cập được xem.
- Người tạo được quản lý.
- ADMIN Gia phả được quản lý nội dung đã chia sẻ.
- Khi tác giả rời Family, nội dung đã chia sẻ vẫn nằm trong Gia phả.

### 12.4. CUSTOM

- Người tạo lựa chọn cụ thể người được xem.
- Chỉ người tạo quản lý nội dung.
- Không mặc định mở rộng quyền cho OWNER hoặc ADMIN.

### 12.5. Chuyển đổi chế độ

Người tạo có thể chuyển nội dung PRIVATE sang chế độ chia sẻ.

Khi chuyển sang chế độ khác, hệ thống cần kiểm tra quyền truy cập và ghi nhận lịch sử thay đổi.

Không được tự động chuyển nội dung đang chia sẻ thành PRIVATE chỉ vì tác giả rời Family.

## 13. Album và phương tiện

Người dùng phải tạo Album trước khi tải ảnh hoặc video vào Album.

Album có:
- Tên.
- Mô tả.
- Ảnh bìa.
- Phạm vi chia sẻ.
- Người tạo.
- Thời gian tạo.

Media có:
- Tên tệp.
- Loại tệp.
- Đường dẫn lưu trữ.
- Dung lượng.
- MIME type.
- Người tải lên.
- Thời gian tải lên.

Tệp nên được lưu trong Object Storage, không lưu trực tiếp nội dung nhị phân lớn trong MySQL.

---

# PHẦN V. PHÂN HỆ GIA PHẢ

## 14. Tổng quan mô hình Gia phả

Gia phả là không gian chung để nhiều Family liên kết và cùng xây dựng cây gia phả.

Một người dùng có thể tham gia nhiều Gia phả.

Một Family có thể liên kết với một hoặc nhiều Gia phả nếu hệ thống cho phép theo chính sách sản phẩm.

Dữ liệu Family và Gia phả phải độc lập.

Việc liên kết Family với Gia phả không biến dữ liệu Family thành dữ liệu Gia phả và không làm thay đổi quyền OWNER Family.

## 15. Các tư cách trong Gia phả

### 15.1. OWNER Genealogy

- Người tạo cây Gia phả.
- Người tạo phải là bố hoặc mẹ, tức chủ Family khởi tạo.
- Mặc định là OWNER Genealogy.
- Điều phối hoạt động của Gia phả.
- Mời Family khác.
- Duyệt yêu cầu liên kết.
- Mở và chốt biểu quyết.
- Quản lý cấu hình Gia phả.
- Có thể nhường quyền hoặc thực hiện quy trình kế nhiệm.

OWNER Genealogy không có phiếu cá nhân riêng.

Nếu OWNER đồng thời là ADMIN đại diện một Family thì người đó bỏ phiếu với tư cách Family, đúng một phiếu.

### 15.2. ADMIN Family đại diện trên Gia phả

- Là bố hoặc mẹ đại diện Family đang liên kết.
- Mỗi Family có đúng một ADMIN đại diện trên một Gia phả.
- Có một phiếu trong biểu quyết.
- Được mời Family khác.
- Có thể được phân công duyệt yêu cầu liên kết.
- Có quyền quản trị đại diện và chỉnh sửa cây theo phạm vi quyền của Gia phả.

ADMIN Family trên Gia phả không đồng nghĩa với OWNER Family.

### 15.3. EDITOR

Điều kiện:
- Thành viên của Family đang liên kết.
- Đủ 18 tuổi.

Quyền:
- Xem toàn bộ cây.
- Thêm người.
- Sửa thông tin người.
- Thêm và chỉnh sửa quan hệ.
- Thêm và chỉnh sửa ghi chú.
- Chỉnh sửa nội dung trên toàn bộ cây, không bị khóa theo từng nhánh.

Quyền này chỉ áp dụng cho Gia phả mà Family của thành viên đã liên kết.

### 15.4. VIEWER

Điều kiện:
- Thành viên dưới 18 tuổi của Family liên kết.

Quyền:
- Xem cây.
- Xem thông tin được phép công khai.
- Xem ghi chú theo phạm vi truy cập.

Không được chỉnh sửa.

### 15.5. Phân biệt các tư cách

| Tư cách | Ý nghĩa |
|---|---|
| OWNER Family | Người tạo Family |
| ADMIN Family | Người được giao quản lý Family |
| OWNER Genealogy | Người tạo và điều phối Gia phả |
| ADMIN đại diện Gia phả | Bố/mẹ đại diện một Family liên kết |
| EDITOR | Thành viên đủ 18 tuổi có quyền chỉnh sửa |
| VIEWER | Thành viên dưới 18 tuổi chỉ xem |

Không được dùng một cột `role` duy nhất để quản lý toàn bộ các tư cách trên.

## 16. Tạo Gia phả

Chỉ bố hoặc mẹ, tức chủ Family, được tạo Gia phả chung.

Quy trình:
1. Người dùng chọn Family của mình.
2. Hệ thống kiểm tra tư cách chủ Family.
3. Người dùng nhập tên Gia phả.
4. Hệ thống tạo không gian Gia phả.
5. Family khởi tạo được liên kết.
6. Người tạo trở thành OWNER Genealogy.
7. Người đại diện Family được xác định.
8. Thành viên được cấp quyền theo tuổi.

Thành viên trưởng thành khác trong Family không được tự tạo Gia phả chung chỉ vì có quyền EDITOR.

## 17. Liên kết Family với Gia phả

Có hai luồng.

### 17.1. Luồng Invite – Mời trực tiếp

Người được phép mời:
- OWNER Genealogy.
- ADMIN đại diện Family đang liên kết.

Quy trình:
1. Chọn Family muốn mời.
2. Hệ thống gửi lời mời đến bố hoặc mẹ đại diện Family được mời.
3. Chủ Family nhận thông báo.
4. Chấp nhận hoặc từ chối.
5. Nếu chấp nhận, Family được liên kết ngay.

Không cần thêm vòng duyệt của OWNER sau khi lời mời trực tiếp đã được chấp nhận.

### 17.2. Luồng Request – Xin liên kết

Quy trình:
1. Bố hoặc mẹ chủ Family tìm Gia phả.
2. Gửi yêu cầu liên kết.
3. Yêu cầu có trạng thái PENDING.
4. OWNER hoặc ADMIN được phân công duyệt xem xét.
5. Chấp nhận thì Family mới được liên kết.
6. Từ chối thì yêu cầu kết thúc.

Yêu cầu PENDING không được cấp quyền chỉnh sửa hoặc biểu quyết.

### 17.3. Sau khi liên kết

- Toàn bộ Family được gắn vào Gia phả.
- Một bố hoặc mẹ được chọn làm ADMIN đại diện.
- Thành viên từ đủ 18 tuổi được cấp EDITOR.
- Thành viên dưới 18 tuổi được cấp VIEWER.
- Một Family chỉ có một phiếu trong biểu quyết.
- Ghi nhận thời điểm liên kết và người phê duyệt.

## 18. Ngắt liên kết Family

Khi Family ngắt liên kết:
- Quyền truy cập qua Family đó chấm dứt.
- EDITOR và VIEWER của Family đó không còn quyền qua liên kết này.
- Family không còn phiếu trong các biểu quyết mới.
- Dữ liệu đã đóng góp trên cây không bị xóa.
- Không làm đứt cây hoặc xóa dữ liệu của Family khác.
- Lịch sử thao tác được giữ lại.

Nếu Family đang giữ vị trí OWNER Genealogy hoặc là nguồn quyền điều phối duy nhất, phải xử lý chuyển giao trước hoặc trong quy trình ngắt liên kết.

Nếu Family liên kết lại:
- Phải thực hiện quy trình liên kết bình thường.
- Quyền cơ bản được cấp lại.
- Không tự động phục hồi đặc quyền OWNER hoặc quyền quản trị cũ.
- Ghi nhận lịch sử liên kết lại.

## 19. Quản lý cây Gia phả

### 19.1. Thông tin một người trong cây

- Họ và tên.
- Tên thường gọi.
- Giới tính.
- Ngày sinh.
- Ngày mất.
- Nơi sinh.
- Nơi mất.
- Ảnh đại diện.
- Tiểu sử.
- Ghi chú.
- Trạng thái hồ sơ.

Thông tin liên hệ cá nhân như số điện thoại, email, địa chỉ cần được kiểm soát quyền hiển thị riêng. Không mặc định công khai toàn bộ cho thành viên Gia phả.

### 19.2. Quan hệ

Hệ thống hỗ trợ:
- Cha – con.
- Mẹ – con.
- Vợ – chồng.

Thứ tự anh chị em có thể được suy ra hoặc lưu dưới dạng thuộc tính thứ tự trong nhóm con cùng cha/mẹ.

Không nên lưu quan hệ anh/em như một quan hệ độc lập nếu có thể suy ra từ quan hệ cha/mẹ – con.

### 19.3. Chỉnh sửa

OWNER, ADMIN đại diện và EDITOR có quyền chỉnh sửa nội dung cây theo quyền được cấp.

Mỗi thao tác cần ghi:
- Người thực hiện.
- Thời điểm.
- Đối tượng thay đổi.
- Giá trị trước.
- Giá trị sau.

### 19.4. Kiểm tra tính hợp lệ

Hệ thống cần:
- Ngăn một người làm tổ tiên của chính mình thông qua vòng lặp.
- Ngăn quan hệ cha/mẹ – con không hợp lệ.
- Cảnh báo khi thay đổi quan hệ làm ảnh hưởng đến nhiều thế hệ.
- Cảnh báo khi gộp hồ sơ có quan hệ khác nhau.
- Lưu lịch sử thay đổi.

## 20. Gộp hồ sơ trùng

Hệ thống hỗ trợ phát hiện hồ sơ có khả năng trùng dựa trên:
- Họ tên.
- Năm sinh.
- Năm mất.
- Quan hệ gia đình.
- Thông tin bổ sung.

Quy trình:
1. Người dùng chọn hai hồ sơ nghi trùng.
2. Hệ thống hiển thị thông tin so sánh.
3. Người dùng chọn hồ sơ chính.
4. Hệ thống hợp nhất thông tin.
5. Quan hệ và ghi chú được bảo toàn.
6. Hồ sơ còn lại được đánh dấu đã gộp.
7. Lưu lịch sử gộp.

Không xóa vật lý hồ sơ cũ ngay sau khi gộp.

## 21. Xóa dữ liệu Gia phả

Chia thành ba loại thao tác.

### 21.1. Xóa người

- Không cần biểu quyết.
- Có xác nhận.
- Đưa vào thùng rác.
- Có khả năng khôi phục.
- Cần kiểm tra các quan hệ liên quan để không làm đứt cây.

### 21.2. Xóa ghi chú

- Không cần biểu quyết.
- Có xác nhận.
- Đưa vào thùng rác.
- Có khả năng khôi phục.

### 21.3. Xóa nhánh

Xóa nhánh là thao tác lớn vì có thể ảnh hưởng nhiều hồ sơ và quan hệ.

**Trường hợp Gia phả chỉ có một Family liên kết:**
- Không cần biểu quyết.
- OWNER xác nhận hậu quả.
- Nhánh được đưa vào thùng rác.

**Trường hợp Gia phả có từ hai Family liên kết:**

Mở biểu quyết với thời hạn:
- 1 ngày.
- 3 ngày.
- 7 ngày.

Điều kiện tham gia:

`Số Family đã bỏ phiếu >= ceil(2 × Tổng Family / 3)`

Điều kiện thông qua:

`Số phiếu đồng ý > Số phiếu không đồng ý`

Phiếu chưa bỏ không tự động được tính là không đồng ý, nhưng vẫn ảnh hưởng điều kiện đủ tham gia.

Ví dụ:
- 3 Family: cần ít nhất 2 Family bỏ phiếu.
- 4 Family: cần ít nhất 3 Family bỏ phiếu.
- 5 Family: cần ít nhất 4 Family bỏ phiếu.

Nếu hết thời hạn mà không đủ điều kiện hoặc không đủ đồng thuận:
- Hủy đề xuất.
- Giữ nguyên nhánh.

Nếu đạt điều kiện:
- Đưa nhánh vào thùng rác.
- Lưu kết quả và danh sách phiếu.

### 21.4. Xóa toàn bộ Gia phả

Bản chất là tách toàn bộ Family khỏi không gian Gia phả chung.

Không đưa Gia phả vào thùng rác và không có bước khôi phục thông thường.

**Nếu chỉ có một Family:**
- OWNER xác nhận hậu quả.
- Tách Family khỏi không gian Gia phả.
- Kết thúc không gian Gia phả chung.

**Nếu có từ hai Family:**
- Mở biểu quyết.
- Thời hạn 1, 3 hoặc 7 ngày.
- Mỗi Family có một phiếu.
- Phải đạt 100% đồng ý.

Chỉ cần một Family không đồng ý hoặc không bỏ phiếu đúng hạn thì không được xóa.

Khi đủ 100%:
- Tách tất cả Family khỏi Gia phả chung.
- Kết thúc không gian Gia phả.
- Không xóa dữ liệu Family riêng.
- Không xóa tài khoản người dùng.

## 22. Thùng rác Gia phả

Áp dụng cho:
- Người.
- Ghi chú.
- Nhánh.

Không áp dụng cho thao tác xóa toàn bộ Gia phả.

Các chức năng:
- Xem mục đã xóa.
- Khôi phục.
- Xóa vĩnh viễn theo chính sách lưu trữ.
- Theo dõi người xóa và thời điểm xóa.

---

# PHẦN VI. YÊU CẦU PHI CHỨC NĂNG

## 23. Bảo mật

### 23.1. Bảo mật tài khoản

- Mật khẩu phải được băm bằng BCrypt hoặc Argon2; không lưu mật khẩu dạng văn bản.
- Email đăng nhập phải được chuẩn hóa và bảo đảm duy nhất trong hệ thống.
- Tài khoản có trạng thái `LOCKED` hoặc `DELETED` không được phép đăng nhập.
- Không tiết lộ email có tồn tại hay không trong các luồng đăng nhập, đăng ký và quên mật khẩu nếu điều đó có thể hỗ trợ dò tìm tài khoản.
- Giới hạn tần suất đăng nhập, gửi email xác thực và yêu cầu đặt lại mật khẩu; áp dụng thời gian chờ hoặc khóa tạm thời khi có dấu hiệu dò mật khẩu.

### 23.2. Phương thức xác thực

Hệ thống hỗ trợ hai phương thức đăng nhập:

- **Email/Mật khẩu:** người dùng đăng ký bằng email và mật khẩu; email cần được xác thực theo chính sách của hệ thống.
- **Google:** người dùng đăng nhập thông qua Google OAuth 2.0 / OpenID Connect.

Đối với Google Login:

- Backend phải xác minh ID Token do Google cấp, bao gồm chữ ký, `iss`, `aud`, `exp` và `nonce` khi luồng sử dụng nonce.
- Sử dụng `sub` của Google làm định danh ổn định cho tài khoản Google; không dùng email làm định danh duy nhất của provider.
- Không tin cậy thông tin người dùng do frontend tự gửi nếu chưa được backend xác minh từ ID Token.
- Không tự động liên kết hai tài khoản chỉ vì email Google trùng email của một tài khoản hiện có. Người dùng phải đăng nhập vào tài khoản hiện có và xác nhận liên kết, hoặc đi qua quy trình xác minh được hệ thống quy định.
- Không lưu Google access token hoặc refresh token nếu hệ thống không có nhu cầu gọi Google API thay mặt người dùng.

### 23.3. Liên kết và hủy liên kết tài khoản

- Một tài khoản HomeTogether có thể liên kết danh tính đăng nhập Google.
- Mỗi danh tính Google (`provider`, `provider_subject`) chỉ được liên kết với tối đa một tài khoản HomeTogether.
- Chỉ người dùng đã xác thực phiên hiện tại mới được thực hiện liên kết hoặc hủy liên kết.
- Không cho phép hủy phương thức đăng nhập cuối cùng nếu tài khoản không còn phương thức nào khác để đăng nhập.
- Các thao tác liên kết/hủy liên kết phải được ghi nhận trong Audit Log.

### 23.4. Access Token và Refresh Token

- Backend sử dụng Spring Security để xác thực và phân quyền API.
- **Thời hạn token được áp dụng:**
  - **Access Token (JWT):** thời hạn **1 ngày** (`86.400` giây).
  - **Refresh Token (mặc định):** thời hạn **3 ngày** (`259.200` giây) khi người dùng đăng nhập thông thường (`rememberMe = false`).
  - **Refresh Token (duy trì đăng nhập):** thời hạn **7 ngày** (`604.800` giây) khi người dùng chủ động chọn **"Duy trì đăng nhập"** (`rememberMe = true`).
- Không lưu Refresh Token dạng rõ trong cơ sở dữ liệu; chỉ lưu giá trị băm.
- Khi làm mới token, hệ thống cần xoay vòng Refresh Token (refresh token rotation); token cũ sau khi đã sử dụng phải bị vô hiệu hóa.
- Khi phát hiện Refresh Token đã bị sử dụng lại sau khi xoay vòng, hệ thống phải thu hồi phiên liên quan và xử lý theo chính sách bảo mật.
- Hỗ trợ thu hồi một phiên cụ thể và đăng xuất khỏi tất cả thiết bị.

### 23.5. Quản lý phiên và thiết bị

- Mỗi lần đăng nhập thành công tạo một bản ghi phiên đăng nhập riêng trong `user_sessions`.
- Người dùng có thể xem các phiên/thiết bị đang đăng nhập, thời điểm hoạt động gần nhất và thông tin thiết bị được hệ thống thu thập.
- Người dùng có thể đăng xuất phiên hiện tại, thu hồi một phiên khác hoặc đăng xuất khỏi tất cả thiết bị.
- Khi phiên bị thu hồi hoặc hết hạn, Refresh Token tương ứng không được tiếp tục sử dụng.
- Thông tin thiết bị như tên thiết bị, hệ điều hành, trình duyệt và User-Agent chỉ mang tính nhận diện tham khảo; không xem đây là bằng chứng xác thực danh tính thiết bị.

### 23.6. Địa chỉ IP và vị trí đăng nhập

- Hệ thống lưu địa chỉ IP (`ip_address`, hỗ trợ IPv4/IPv6) tại thời điểm đăng nhập để phục vụ bảo mật, chống brute-force, phát hiện đăng nhập bất thường và hiển thị lịch sử truy cập cho chính chủ tài khoản.
- **Ưu tiên định vị gần đúng từ IP (`IP_GEOLOCATION`):** suy ra quốc gia, vùng/tỉnh thành, thành phố (và tọa độ ước lượng nếu dịch vụ GeoIP hỗ trợ). Không bao giờ mô tả vị trí IP là vị trí GPS chính xác.
- **GPS tùy chọn (`GPS`):** chỉ thu thập kinh độ/vĩ độ GPS khi người dùng chủ động cấp quyền; lưu `location_source = 'GPS'` và thời điểm đồng ý tại `user_sessions.location_consent_at`. Không yêu cầu quyền GPS chỉ để đăng nhập thông thường và **không theo dõi vị trí liên tục trong nền**.
- **Fallback an toàn (`UNKNOWN`):** nếu không xác định được vị trí (IP nội bộ, lỗi dịch vụ GeoIP hoặc người dùng không cấp GPS), hệ thống vẫn cho phép đăng nhập bình thường và lưu `location_source = 'UNKNOWN'`.
- Lưu thời điểm xác định vị trí tại `location_resolved_at` (UTC).

### 23.7. Lịch sử đăng nhập

- Ghi nhận **mọi** lần đăng nhập với trạng thái rõ ràng: `SUCCESS` (thành công), `FAILED` (thất bại), `BLOCKED` (bị hệ thống chặn).
- Mỗi bản ghi lưu: `user_id` (nullable nếu không xác định được tài khoản), `session_id` (nullable nếu chưa tạo được phiên), `login_method` (`PASSWORD`, `GOOGLE`), `outcome`, `failure_reason` (mã lý do an toàn), `occurred_at` (UTC), thông tin thiết bị (`device_id`, `device_name`, `device_type`, `operating_system`, `os_version`, `browser`, `browser_version`, `user_agent`), `ip_address`, thông tin vị trí (`location_country`, `location_region`, `location_city`, `location_latitude`, `location_longitude`, `location_source`, `location_resolved_at`), và cờ cảnh báo bất thường (`is_suspicious`, `suspicious_reason`).
- Không ghi mật khẩu, access token, refresh token dạng thô, OTP, token đặt lại mật khẩu hay Google ID Token vào `login_history`, `audit_logs` hoặc application logs.
- Lịch sử đăng nhập tồn tại độc lập với `user_sessions` để không bị mất sau khi phiên bị đăng xuất, thu hồi hoặc hết hạn.

### 23.8. Quyền riêng tư và lưu trữ dữ liệu

- **Ranh giới truy cập tuyệt đối:** chỉ chủ tài khoản (`user_id = currentUser.id`) mới được xem `user_sessions` và `login_history` (bao gồm IP và vị trí) của mình. `OWNER Family`, `ADMIN Family`, `OWNER Genealogy`, `ADMIN đại diện`, `EDITOR` và `VIEWER` không có bất kỳ quyền nào để xem dữ liệu đăng nhập của thành viên khác.
- Chỉ thu thập thông tin thiết bị, IP và vị trí ở mức cần thiết cho mục đích bảo mật tài khoản.
- **Chính sách lưu trữ và dọn dữ liệu (Retention Policy):**
  - `user_sessions`: giữ các phiên đã hết hạn/thu hồi trong thời hạn kiểm toán (đề xuất 90 ngày) rồi dọn tự động; không ảnh hưởng đến `login_history`.
  - `login_history`: đề xuất lưu chi tiết IP/vị trí trong 180 ngày (hoặc theo quyết định chốt ở Phần XIII), sau đó ẩn danh hóa IP/tọa độ hoặc xóa định kỳ theo chính sách bảo mật và pháp luật áp dụng.
  - `email_verification_tokens` và `password_reset_tokens`: dọn các bản ghi đã dùng hoặc hết hạn định kỳ (ví dụ sau 7–30 ngày).
  - Khi người dùng xóa tài khoản vĩnh viễn theo quy trình retention, dữ liệu IP/vị trí/User-Agent trong lịch sử phải được xóa hoặc ẩn danh hóa.

### 23.9. Bảo vệ API và dữ liệu

- Sử dụng HTTPS cho toàn bộ kết nối.
- Kiểm tra quyền ở backend trên từng tài nguyên; không dựa vào việc ẩn nút ở frontend để bảo vệ dữ liệu.
- Bảo vệ API khỏi truy cập chéo Family và Gia phả.
- Tệp media cần kiểm tra quyền trước khi cung cấp.
- Các thao tác quan trọng phải ghi Audit Log.

## 24. Toàn vẹn dữ liệu

- Dùng khóa ngoại cho các quan hệ phù hợp.
- Dùng transaction cho nghiệp vụ thay đổi nhiều bảng.
- Không xóa dữ liệu lịch sử quan trọng bằng cascade delete.
- Soft Delete cho các dữ liệu cần khôi phục.
- Có kiểm soát trùng lặp lời mời và yêu cầu liên kết.
- Biểu quyết phải có snapshot danh sách Family tham gia.

## 25. Hiệu năng

- Phân trang các danh sách dài.
- Index các trường thường xuyên tìm kiếm.
- Không truy vấn toàn bộ cây Gia phả nếu chỉ cần một phần.
- Lưu media ngoài MySQL.
- Dùng cache cho dữ liệu phù hợp, không cache quyền truy cập theo cách gây lộ dữ liệu.
- Tối ưu truy vấn thống kê thu chi theo Family và thời gian.

## 26. Audit Log

Các thao tác cần ghi nhận:
- **Xác thực & bảo mật tài khoản (`scope_type = 'USER'`):**
  - Đăng ký tài khoản (`AUTH_REGISTER`) và xác minh email (`AUTH_EMAIL_VERIFIED`).
  - Đăng nhập thành công (`AUTH_LOGIN_SUCCESS`), đăng nhập thất bại (`AUTH_LOGIN_FAILED`), đăng nhập bị chặn (`AUTH_LOGIN_BLOCKED`).
  - Đăng xuất phiên hiện tại (`AUTH_LOGOUT`), thu hồi một phiên đăng nhập (`AUTH_SESSION_REVOKED`), đăng xuất tất cả thiết bị (`AUTH_LOGOUT_ALL`).
  - Phát hiện tái sử dụng Refresh Token (`AUTH_REFRESH_TOKEN_REUSE_DETECTED`).
  - Liên kết Google (`AUTH_GOOGLE_LINKED`) và hủy liên kết Google (`AUTH_GOOGLE_UNLINKED`).
  - Yêu cầu đặt lại mật khẩu (`AUTH_PASSWORD_RESET_REQUESTED`), đặt lại mật khẩu (`AUTH_PASSWORD_RESET_COMPLETED`) và đổi mật khẩu (`AUTH_PASSWORD_CHANGED`).
- **Family & Gia phả (`scope_type = 'FAMILY'` / `'GENEALOGY'`):**
  - Tạo Family.
  - Mời hoặc xóa thành viên.
  - Thay đổi vai trò.
  - Chuyển OWNER.
  - Giải tán Family.
  - Liên kết hoặc ngắt liên kết Gia phả.
  - Thay đổi OWNER Genealogy.
  - Mở, bỏ phiếu hoặc hủy biểu quyết.
  - Xóa nhánh.
  - Xóa người.
  - Xóa ghi chú.
  - Thay đổi quan hệ.
  - Gộp hồ sơ.

Thông tin lưu:
- Người thực hiện (nếu xác định được).
- Loại hành động.
- Đối tượng.
- Dữ liệu trước và sau ở mức cần thiết, không chứa mật khẩu hoặc token bí mật.
- Thời điểm.
- Kết quả.
- Lý do nếu có.

**Phân biệt với `login_history`:** Audit Log ghi nhận sự kiện bảo mật/nghiệp vụ quan trọng phục vụ kiểm toán; `login_history` là dữ liệu chuyên biệt để hiển thị và tra cứu các lần đăng nhập của người dùng. Hai nhóm dữ liệu có thể cùng ghi nhận sự kiện đăng nhập nhưng phục vụ mục đích và chính sách truy cập/lưu trữ khác nhau.

---

# PHẦN VII. THIẾT KẾ CƠ SỞ DỮ LIỆU

## 27. Nguyên tắc thiết kế

Sử dụng MySQL 8.0+ với InnoDB.

Các nguyên tắc:
1. Chuẩn hóa dữ liệu, hạn chế lặp thông tin.
2. Dùng UUID hoặc BIGINT làm khóa chính thống nhất. Thiết kế dưới đây chọn BIGINT UNSIGNED để đơn giản triển khai.
3. Các bảng nghiệp vụ có `created_at`, `updated_at`.
4. Bảng cần khôi phục có `deleted_at`.
5. Tiền sử dụng `decimal(15,2)`, không dùng FLOAT.
6. Thời gian lưu theo UTC; hiển thị theo múi giờ người dùng.
7. Không dùng một cột role chung cho Family và Gia phả.
8. Không dùng một bảng membership chung cho tất cả phạm vi nếu làm mất ý nghĩa quyền.
9. Dữ liệu media lưu ở Object Storage.
10. Mỗi bảng có chỉ mục phục vụ truy vấn thường xuyên.

## 28. Nhóm bảng tài khoản

### 28.1. `users`

Lưu tài khoản người dùng HomeTogether. `password_hash` có thể để `NULL` đối với tài khoản chỉ đăng nhập qua provider bên ngoài và chưa thiết lập mật khẩu. Tất cả cột thời gian dùng `datetime(3)` lưu theo UTC.

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| email | varchar(255) | Email đăng nhập, unique sau khi chuẩn hóa |
| password_hash | varchar(255) | Mật khẩu đã băm (BCrypt/Argon2); nullable nếu chỉ dùng OAuth |
| full_name | varchar(150) | Họ tên |
| avatar_url | varchar(500) | Ảnh đại diện |
| phone | varchar(20) | Số điện thoại |
| date_of_birth | date | Ngày sinh |
| gender | varchar(20) | Giới tính |
| status | varchar(30) | `ACTIVE`, `LOCKED`, `DELETED` |
| failed_login_attempts | int unsigned | Số lần đăng nhập mật khẩu thất bại liên tiếp (mặc định `0`) |
| locked_until | datetime(3) | Thời điểm hết khóa tạm thời do đăng nhập sai nhiều lần (nullable) |
| email_verified_at | datetime(3) | Thời điểm xác thực email |
| last_login_at | datetime(3) | Lần đăng nhập thành công gần nhất |
| created_at | datetime(3) | Ngày tạo |
| updated_at | datetime(3) | Ngày cập nhật |
| deleted_at | datetime(3) | Thời điểm xóa mềm |

### 28.2. `auth_identities`

Lưu các danh tính đăng nhập từ provider bên ngoài, hiện tại hỗ trợ Google. Bảng này tách định danh provider khỏi thông tin hồ sơ người dùng.

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| user_id | bigint unsigned | FK `users(id)` |
| provider | varchar(30) | Nhà cung cấp (`GOOGLE`) |
| provider_subject | varchar(255) | Định danh ổn định từ provider; Google dùng claim `sub` |
| provider_email | varchar(255) | Email provider trả về tại thời điểm liên kết |
| email_verified | boolean | Provider xác nhận email đã verified hay chưa |
| created_at | datetime(3) | Ngày liên kết |
| updated_at | datetime(3) | Ngày cập nhật |

Ràng buộc:
- Unique (`provider`, `provider_subject`) để một danh tính Google không thể liên kết với nhiều tài khoản.
- Unique (`user_id`, `provider`) để mỗi người dùng chỉ liên kết tối đa một tài khoản Google.
- Không lưu ID Token, Google access token hoặc Google refresh token trong bảng này.

### 28.3. `password_reset_tokens`

Lưu token dùng một lần cho luồng quên mật khẩu.

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| user_id | bigint unsigned | FK `users(id)` |
| token_hash | varchar(255) | Giá trị băm (SHA-256) của token đặt lại mật khẩu, unique |
| expires_at | datetime(3) | Thời điểm hết hạn |
| used_at | datetime(3) | Thời điểm đã sử dụng (nullable; không cho tái sử dụng nếu khác NULL) |
| created_at | datetime(3) | Thời điểm tạo |

### 28.4. `email_verification_tokens`

Lưu mã OTP hoặc token liên kết xác minh email dùng một lần, phục vụ luồng đăng ký và gửi lại email xác minh.

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| user_id | bigint unsigned | FK `users(id)` |
| token_hash | varchar(255) | Giá trị băm (SHA-256) của mã OTP hoặc token liên kết, unique |
| verification_type | varchar(20) | `OTP`, `LINK` |
| failed_attempts | int unsigned | Số lần nhập sai mã xác minh (mặc định `0`) |
| expires_at | datetime(3) | Thời điểm hết hạn |
| used_at | datetime(3) | Thời điểm xác minh thành công (nullable) |
| created_at | datetime(3) | Thời điểm tạo |

### 28.5. `user_sessions`

Quản lý từng phiên đăng nhập, vòng đời Refresh Token (hỗ trợ rotation & phát hiện reuse) và thông tin thiết bị phục vụ trang quản lý thiết bị.

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| user_id | bigint unsigned | FK `users(id)` |
| token_family_id | char(36) | UUID nhóm chuỗi xoay vòng Refresh Token của phiên |
| refresh_token_hash | varchar(255) | Refresh Token hiện hành đã băm (SHA-256), unique |
| previous_refresh_token_hash | varchar(255) | Hash Refresh Token ngay trước lần xoay vòng gần nhất (phát hiện reuse) |
| device_id | varchar(100) | Định danh thiết bị do hệ thống cấp (tham khảo, không phải bằng chứng xác thực phần cứng) |
| device_type | varchar(30) | `DESKTOP`, `LAPTOP`, `MOBILE`, `TABLET`, `OTHER`, `UNKNOWN` |
| device_name | varchar(150) | Tên/nhãn thiết bị do người dùng đặt hoặc hệ thống gợi ý |
| operating_system | varchar(100) | Hệ điều hành (`Windows`, `macOS`, `Linux`, `Android`, `iOS`...) |
| os_version | varchar(50) | Phiên bản hệ điều hành nếu xác định được |
| browser | varchar(100) | Trình duyệt (`Chrome`, `Edge`, `Safari`, `Firefox`...) |
| browser_version | varchar(50) | Phiên bản trình duyệt nếu xác định được |
| user_agent | varchar(1000) | Chuỗi User-Agent tại thời điểm tạo/cập nhật phiên |
| ip_address | varchar(45) | Địa chỉ IPv4/IPv6 gần nhất của phiên |
| location_country | varchar(100) | Quốc gia ước lượng |
| location_region | varchar(120) | Tỉnh/thành phố hoặc vùng địa lý |
| location_city | varchar(120) | Thành phố ước lượng |
| location_latitude | decimal(10,7) | Vĩ độ (từ GeoIP đáng tin cậy hoặc GPS khi người dùng cấp quyền) |
| location_longitude | decimal(10,7) | Kinh độ (từ GeoIP đáng tin cậy hoặc GPS khi người dùng cấp quyền) |
| location_source | varchar(20) | `IP_GEOLOCATION`, `GPS`, `UNKNOWN` |
| location_resolved_at | datetime(3) | Thời điểm xác định vị trí |
| location_consent_at | datetime(3) | Thời điểm người dùng chủ động cấp quyền GPS (nullable) |
| last_seen_at | datetime(3) | Thời điểm hoạt động gần nhất của phiên |
| expires_at | datetime(3) | Thời điểm hết hạn phiên |
| logged_out_at | datetime(3) | Thời điểm người dùng chủ động đăng xuất phiên (nullable) |
| revoked_at | datetime(3) | Thời điểm thu hồi phiên (nullable) |
| revoked_reason | varchar(50) | Lý do thu hồi (`LOGOUT`, `LOGOUT_ALL`, `REMOTE_REVOKE`, `PASSWORD_CHANGE`, `PASSWORD_RESET`, `TOKEN_REUSE_DETECTED`, `ADMIN_REVOKE`) |
| created_at | datetime(3) | Thời điểm đăng nhập/tạo phiên |
| updated_at | datetime(3) | Thời điểm cập nhật gần nhất |

### 28.6. `login_history`

Lưu lịch sử mọi lần đăng nhập (thành công, thất bại, bị chặn) để người dùng tra cứu và phục vụ cảnh báo bất thường. Bản ghi thất bại có thể để `user_id = NULL` nếu email không khớp tài khoản nào.

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| user_id | bigint unsigned | FK `users(id)`, nullable nếu không xác định được tài khoản |
| session_id | bigint unsigned | FK `user_sessions(id)`, nullable nếu chưa tạo được phiên |
| login_method | varchar(20) | `PASSWORD`, `GOOGLE` |
| outcome | varchar(20) | `SUCCESS`, `FAILED`, `BLOCKED` |
| failure_reason | varchar(100) | Mã nguyên nhân an toàn (`INVALID_CREDENTIALS`, `EMAIL_NOT_VERIFIED`, `ACCOUNT_LOCKED`, `ACCOUNT_TEMP_LOCKED`, `RATE_LIMITED`, `GOOGLE_TOKEN_INVALID`, `EMAIL_COLLISION_REQUIRES_LINK`, ...) |
| device_id | varchar(100) | Định danh thiết bị do hệ thống cấp nếu có |
| device_type | varchar(30) | `DESKTOP`, `LAPTOP`, `MOBILE`, `TABLET`, `OTHER`, `UNKNOWN` |
| device_name | varchar(150) | Tên/nhãn thiết bị |
| operating_system | varchar(100) | Hệ điều hành |
| os_version | varchar(50) | Phiên bản hệ điều hành |
| browser | varchar(100) | Trình duyệt |
| browser_version | varchar(50) | Phiên bản trình duyệt |
| user_agent | varchar(1000) | User-Agent |
| ip_address | varchar(45) | Địa chỉ IP tại thời điểm đăng nhập |
| location_country | varchar(100) | Quốc gia |
| location_region | varchar(120) | Tỉnh/thành phố hoặc vùng địa lý |
| location_city | varchar(120) | Thành phố |
| location_latitude | decimal(10,7) | Vĩ độ nếu có nguồn tin cậy |
| location_longitude | decimal(10,7) | Kinh độ nếu có nguồn tin cậy |
| location_source | varchar(20) | `IP_GEOLOCATION`, `GPS`, `UNKNOWN` |
| location_resolved_at | datetime(3) | Thời điểm xác định vị trí |
| is_suspicious | boolean | Đánh dấu lần đăng nhập có dấu hiệu bất thường (mặc định `false`) |
| suspicious_reason | varchar(100) | Lý do cảnh báo (`NEW_DEVICE`, `UNUSUAL_LOCATION`, `MULTIPLE_FAILURES`, ...) |
| occurred_at | datetime(3) | Thời điểm xảy ra lần đăng nhập (UTC) |

### 28.7. Quan hệ giữa các bảng

- `users` 1-N `auth_identities`.
- `users` 1-N `email_verification_tokens`.
- `users` 1-N `password_reset_tokens`.
- `users` 1-N `user_sessions`.
- `users` 1-N `login_history` (`user_id` nullable với lần đăng nhập thất bại không xác định được tài khoản).
- `user_sessions` 1-N `login_history` (`session_id` nullable với lần đăng nhập thất bại hoặc bị chặn).

### 28.8. Quy tắc xử lý đăng nhập

- **Đăng nhập thành công:** xác minh thông tin đăng nhập (hoặc Google ID Token), kiểm tra `users.status = 'ACTIVE'` và `locked_until`, tạo `user_sessions`, ghi `login_history` với `outcome = 'SUCCESS'`, reset `failed_login_attempts = 0`, cập nhật `users.last_login_at` và ghi `audit_logs` trong cùng transaction. Nếu phát hiện thiết bị mới hoặc vị trí bất thường, đánh dấu `is_suspicious = true` và tạo `notifications`.
- **Đăng nhập thất bại hoặc bị chặn:** tăng `failed_login_attempts` (nếu xác định được user và sai mật khẩu), áp dụng `locked_until` nếu vượt ngưỡng, ghi `login_history` với `FAILED`/`BLOCKED` + `failure_reason`, ghi `audit_logs`; tuyệt đối không tạo `user_sessions` và không cấp token.
- **Làm mới token (Refresh Token Rotation):** tìm phiên theo `refresh_token_hash`; kiểm tra phiên chưa hết hạn (`expires_at > now()`) và chưa bị thu hồi (`revoked_at IS NULL`). Nếu hash khớp `previous_refresh_token_hash` (tái sử dụng token đã bị thay thế), lập tức thu hồi toàn bộ phiên cùng `token_family_id` (`revoked_reason = 'TOKEN_REUSE_DETECTED'`), ghi `audit_logs` và thông báo bất thường. Nếu hợp lệ, xoay vòng sinh Refresh Token mới, chuyển hash cũ sang `previous_refresh_token_hash`, cập nhật `refresh_token_hash` và `last_seen_at`.
- **Đăng xuất / thu hồi phiên:** cập nhật `logged_out_at` (khi chủ động đăng xuất), `revoked_at` và `revoked_reason`; Refresh Token mất hiệu lực ngay lập tức; giữ nguyên `login_history`.
- **Bảo mật log:** không ghi mật khẩu, JWT, Refresh Token dạng thô, OTP, token đặt lại mật khẩu hoặc Google ID Token vào `login_history`, `audit_logs` hay log ứng dụng.

---

## 29. Nhóm bảng Family

### 29.1. `families`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| name | varchar(150) | Tên Family |
| description | text | Mô tả |
| avatar_url | varchar(500) | Ảnh đại diện |
| created_by | bigint unsigned | FK users |
| status | varchar(30) | ACTIVE, DISBANDED |
| created_at | datetime | Ngày tạo |
| updated_at | datetime | Ngày cập nhật |
| deleted_at | datetime | Xóa mềm |

`created_by` là người tạo Family và mặc định trở thành OWNER.

### 29.2. `family_members`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| family_id | bigint unsigned | FK families |
| user_id | bigint unsigned | FK users |
| role | varchar(20) | OWNER, ADMIN, MEMBER, VIEWER |
| status | varchar(20) | ACTIVE, LEFT, REMOVED |
| joined_at | datetime | Ngày tham gia |
| left_at | datetime | Ngày rời |
| created_at | datetime | Ngày tạo |
| updated_at | datetime | Ngày cập nhật |

Ràng buộc:
- Unique `(family_id, user_id)` nếu quản lý một membership duy nhất và cập nhật trạng thái trên bản ghi đó.
- Mỗi Family chỉ có một OWNER đang hoạt động.
- Không cho phép xóa OWNER khi chưa chuyển quyền.
- Cần kiểm tra tuổi và ngày sinh ở nghiệp vụ khi cấp quyền liên quan Gia phả.

### 29.3. `family_invitations`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| family_id | bigint unsigned | FK families |
| invited_by | bigint unsigned | Người gửi |
| invited_email | varchar(255) | Email được mời |
| invited_user_id | bigint unsigned | User nếu đã xác định |
| token_hash | varchar(255) | Mã lời mời |
| status | varchar(20) | PENDING, ACCEPTED, REJECTED, EXPIRED, REVOKED |
| expires_at | datetime | Hết hạn |
| responded_at | datetime | Thời điểm phản hồi |
| created_at | datetime | Ngày tạo |

### 29.4. `family_role_histories`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| family_id | bigint unsigned | Family |
| user_id | bigint unsigned | Thành viên |
| old_role | varchar(20) | Vai trò cũ |
| new_role | varchar(20) | Vai trò mới |
| changed_by | bigint unsigned | Người thay đổi |
| reason | text | Lý do |
| created_at | datetime | Thời điểm |

### 29.5. `family_settings`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| family_id | bigint unsigned | FK families, unique |
| timezone | varchar(100) | Múi giờ |
| currency | varchar(10) | Đơn vị tiền |
| allow_member_invite | boolean | Cho phép MEMBER mời hay không |
| created_at | datetime | Ngày tạo |
| updated_at | datetime | Ngày cập nhật |

---

## 30. Nhóm bảng tài chính

### 30.1. `finance_categories`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| family_id | bigint unsigned | FK families, null nếu SYSTEM |
| name | varchar(100) | Tên danh mục |
| type | varchar(20) | INCOME, EXPENSE |
| source | varchar(20) | SYSTEM, CUSTOM |
| icon | varchar(100) | Icon |
| is_active | boolean | Trạng thái |
| created_by | bigint unsigned | Người tạo |
| created_at | datetime | Ngày tạo |
| updated_at | datetime | Ngày cập nhật |

### 30.2. `finance_transactions`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| family_id | bigint unsigned | FK families |
| category_id | bigint unsigned | FK finance_categories |
| created_by | bigint unsigned | Người tạo |
| type | varchar(20) | INCOME, EXPENSE |
| amount | decimal(15,2) | Số tiền |
| title | varchar(200) | Nội dung |
| description | text | Ghi chú |
| transaction_date | date | Ngày giao dịch |
| status | varchar(20) | ACTIVE, CANCELLED |
| created_at | datetime | Ngày tạo |
| updated_at | datetime | Ngày cập nhật |
| deleted_at | datetime | Xóa mềm |

### 30.3. `transaction_contributors`

Lưu người đóng góp hoặc người chi trả cho một giao dịch.

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| transaction_id | bigint unsigned | FK finance_transactions |
| user_id | bigint unsigned | FK users |
| amount | decimal(15,2) | Số tiền đóng góp |
| note | varchar(255) | Ghi chú |
| created_at | datetime | Ngày tạo |

Tổng đóng góp có thể nhỏ hơn hoặc bằng số tiền giao dịch tùy nghiệp vụ. Không được tự động cộng thêm tổng đóng góp vào giao dịch đã ghi nhận.

### 30.4. `family_budgets`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| family_id | bigint unsigned | FK families |
| category_id | bigint unsigned | FK finance_categories, null nếu toàn bộ |
| name | varchar(150) | Tên ngân sách |
| limit_amount | decimal(15,2) | Hạn mức |
| warning_percent | decimal(5,2) | Ngưỡng cảnh báo |
| start_date | date | Ngày bắt đầu |
| end_date | date | Ngày kết thúc |
| status | varchar(20) | ACTIVE, COMPLETED, CANCELLED |
| created_by | bigint unsigned | Người tạo |
| created_at | datetime | Ngày tạo |
| updated_at | datetime | Ngày cập nhật |

Số tiền đã chi được tính từ giao dịch hợp lệ, không nên lưu một con số tổng cố định mà không có cơ chế đồng bộ.

### 30.5. `savings_goals`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| family_id | bigint unsigned | FK families |
| name | varchar(150) | Tên mục tiêu |
| description | text | Mô tả |
| target_amount | decimal(15,2) | Số tiền mục tiêu |
| current_amount | decimal(15,2) | Tiến độ hiện tại |
| start_date | date | Ngày bắt đầu |
| target_date | date | Ngày dự kiến hoàn thành |
| status | varchar(20) | ACTIVE, COMPLETED, CANCELLED |
| created_by | bigint unsigned | Người tạo |
| created_at | datetime | Ngày tạo |
| updated_at | datetime | Ngày cập nhật |

---

## 31. Nhóm bảng lịch và công việc

### 31.1. `family_events`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| family_id | bigint unsigned | FK families |
| title | varchar(200) | Tên sự kiện |
| description | text | Mô tả |
| location | varchar(255) | Địa điểm |
| start_at | datetime | Bắt đầu |
| end_at | datetime | Kết thúc |
| all_day | boolean | Sự kiện cả ngày |
| created_by | bigint unsigned | Người tạo |
| status | varchar(20) | ACTIVE, CANCELLED |
| created_at | datetime | Ngày tạo |
| updated_at | datetime | Ngày cập nhật |
| deleted_at | datetime | Xóa mềm |

### 31.2. `event_participants`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| event_id | bigint unsigned | FK family_events |
| user_id | bigint unsigned | FK users |
| response_status | varchar(20) | PENDING, ACCEPTED, DECLINED |
| created_at | datetime | Ngày tạo |

### 31.3. `family_tasks`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| family_id | bigint unsigned | FK families |
| title | varchar(200) | Tên công việc |
| description | text | Mô tả |
| assigned_to | bigint unsigned | Người được giao |
| created_by | bigint unsigned | Người tạo |
| due_at | datetime | Hạn hoàn thành |
| status | varchar(20) | TODO, IN_PROGRESS, COMPLETED, CANCELLED |
| completed_at | datetime | Hoàn thành |
| created_at | datetime | Ngày tạo |
| updated_at | datetime | Ngày cập nhật |
| deleted_at | datetime | Xóa mềm |

---

## 32. Nhóm bảng Ký ức và Album

### 32.1. `memory_albums`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| family_id | bigint unsigned | FK families, nullable |
| genealogy_id | bigint unsigned | FK genealogies, nullable |
| created_by | bigint unsigned | FK users |
| title | varchar(200) | Tên Album |
| description | text | Mô tả |
| cover_media_id | bigint unsigned | Ảnh bìa |
| visibility | varchar(20) | PRIVATE, FAMILY, GENEALOGY, CUSTOM |
| status | varchar(20) | ACTIVE, HIDDEN |
| created_at | datetime | Ngày tạo |
| updated_at | datetime | Ngày cập nhật |
| deleted_at | datetime | Xóa mềm |

### 32.2. `media_files`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| uploaded_by | bigint unsigned | FK users |
| storage_provider | varchar(50) | Nhà cung cấp |
| storage_key | varchar(500) | Khóa lưu trữ |
| original_name | varchar(255) | Tên gốc |
| mime_type | varchar(100) | MIME |
| file_size | bigint unsigned | Dung lượng |
| media_type | varchar(20) | IMAGE, VIDEO, DOCUMENT |
| created_at | datetime | Ngày tải lên |
| deleted_at | datetime | Xóa mềm |

### 32.3. `album_media`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| album_id | bigint unsigned | FK memory_albums |
| media_id | bigint unsigned | FK media_files |
| uploaded_by | bigint unsigned | FK users |
| caption | varchar(500) | Chú thích |
| sort_order | int | Thứ tự |
| created_at | datetime | Ngày thêm |

### 32.4. `memories`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| created_by | bigint unsigned | FK users |
| family_id | bigint unsigned | FK families, nullable |
| genealogy_id | bigint unsigned | FK genealogies, nullable |
| album_id | bigint unsigned | FK memory_albums, nullable |
| title | varchar(200) | Tiêu đề |
| content | longtext | Nội dung câu chuyện |
| memory_date | date | Ngày xảy ra |
| visibility | varchar(20) | PRIVATE, FAMILY, GENEALOGY, CUSTOM |
| status | varchar(20) | ACTIVE, HIDDEN |
| created_at | datetime | Ngày tạo |
| updated_at | datetime | Ngày cập nhật |
| deleted_at | datetime | Xóa mềm |

### 32.5. `memory_custom_viewers`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| memory_id | bigint unsigned | FK memories |
| user_id | bigint unsigned | FK users |
| created_at | datetime | Ngày cấp quyền |

### 32.6. `memory_media`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| memory_id | bigint unsigned | FK memories |
| media_id | bigint unsigned | FK media_files |
| sort_order | int | Thứ tự |
| created_at | datetime | Ngày thêm |

---

## 33. Nhóm bảng Gia phả

### 33.1. `genealogies`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| name | varchar(200) | Tên Gia phả |
| description | text | Mô tả |
| created_by | bigint unsigned | Người tạo |
| owner_user_id | bigint unsigned | OWNER Genealogy hiện tại |
| status | varchar(20) | ACTIVE, DISBANDED |
| created_at | datetime | Ngày tạo |
| updated_at | datetime | Ngày cập nhật |
| deleted_at | datetime | Xóa mềm kỹ thuật nếu cần |

`created_by` không thay đổi. `owner_user_id` thay đổi khi chuyển giao quyền OWNER.

### 33.2. `genealogy_families`

Bảng liên kết Family với Gia phả.

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| genealogy_id | bigint unsigned | FK genealogies |
| family_id | bigint unsigned | FK families |
| representative_user_id | bigint unsigned | ADMIN đại diện |
| linked_by | bigint unsigned | Người xác nhận |
| linked_at | datetime | Ngày liên kết |
| unlinked_at | datetime | Ngày ngắt liên kết |
| status | varchar(20) | ACTIVE, UNLINKED |
| created_at | datetime | Ngày tạo |

Ràng buộc:
- Mỗi cặp `(genealogy_id, family_id)` chỉ có một liên kết đang hoạt động.
- Mỗi Family có một đại diện trong từng Gia phả.
- Một Family có thể tham gia nhiều Gia phả nếu chính sách sản phẩm cho phép.
- Không dùng `family_members.role` để xác định vai trò OWNER Genealogy.

### 33.3. `genealogy_family_members`

Lưu quyền của từng thành viên Family trong Gia phả.

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| genealogy_family_id | bigint unsigned | FK genealogy_families |
| user_id | bigint unsigned | FK users |
| role | varchar(20) | ADMIN, EDITOR, VIEWER |
| status | varchar(20) | ACTIVE, REVOKED |
| assigned_at | datetime | Ngày cấp |
| revoked_at | datetime | Ngày thu hồi |
| created_at | datetime | Ngày tạo |

Quy tắc:
- ADMIN là người đại diện Family.
- EDITOR là thành viên đủ 18 tuổi.
- VIEWER là thành viên dưới 18 tuổi.
- OWNER Genealogy được quản lý riêng tại `genealogies.owner_user_id`.
- OWNER Genealogy không tự động có thêm một membership hoặc phiếu riêng.

### 33.4. `genealogy_invitations`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| genealogy_id | bigint unsigned | FK genealogies |
| family_id | bigint unsigned | Family được mời |
| invited_by | bigint unsigned | Người mời |
| invited_representative_id | bigint unsigned | Người nhận lời mời |
| status | varchar(20) | PENDING, ACCEPTED, REJECTED, EXPIRED, REVOKED |
| expires_at | datetime | Hết hạn |
| responded_at | datetime | Phản hồi |
| created_at | datetime | Ngày tạo |

### 33.5. `genealogy_link_requests`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| genealogy_id | bigint unsigned | Gia phả |
| family_id | bigint unsigned | Family xin liên kết |
| requested_by | bigint unsigned | Người gửi |
| reviewed_by | bigint unsigned | Người duyệt |
| status | varchar(20) | PENDING, APPROVED, REJECTED, CANCELLED |
| review_note | text | Ghi chú |
| reviewed_at | datetime | Ngày duyệt |
| created_at | datetime | Ngày tạo |

### 33.6. `genealogy_persons`

Lưu hồ sơ từng người trên cây.

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| genealogy_id | bigint unsigned | FK genealogies |
| full_name | varchar(200) | Họ tên |
| alternate_name | varchar(200) | Tên khác |
| gender | varchar(20) | Giới tính |
| birth_date | date | Ngày sinh |
| death_date | date | Ngày mất |
| birth_place | varchar(255) | Nơi sinh |
| death_place | varchar(255) | Nơi mất |
| biography | longtext | Tiểu sử |
| avatar_media_id | bigint unsigned | FK media_files |
| is_living | boolean | Còn sống |
| created_by | bigint unsigned | Người tạo |
| updated_by | bigint unsigned | Người cập nhật |
| merged_into_person_id | bigint unsigned | Hồ sơ được gộp vào |
| created_at | datetime | Ngày tạo |
| updated_at | datetime | Ngày cập nhật |
| deleted_at | datetime | Xóa mềm |

### 33.7. `genealogy_relationships`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| genealogy_id | bigint unsigned | FK genealogies |
| person_id | bigint unsigned | Người liên quan |
| related_person_id | bigint unsigned | Người được liên quan |
| relationship_type | varchar(20) | PARENT, SPOUSE |
| parent_type | varchar(10) | BIOLOGICAL, ADOPTIVE, UNKNOWN |
| created_by | bigint unsigned | Người tạo |
| created_at | datetime | Ngày tạo |
| deleted_at | datetime | Xóa mềm |

Quy ước:
- PARENT: `person_id` là cha/mẹ, `related_person_id` là con.
- SPOUSE: hai người có quan hệ vợ/chồng.
- Quan hệ anh/chị/em được suy ra từ quan hệ cha/mẹ – con.
- Cần kiểm tra vòng lặp khi thêm quan hệ.
- Với quan hệ vợ/chồng, cần xử lý tính đối xứng ở tầng nghiệp vụ để tránh lưu hai bản ghi trùng.

### 33.8. `genealogy_notes`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| genealogy_id | bigint unsigned | FK genealogies |
| person_id | bigint unsigned | FK genealogy_persons, nullable |
| title | varchar(200) | Tiêu đề |
| content | longtext | Nội dung |
| created_by | bigint unsigned | Người tạo |
| updated_by | bigint unsigned | Người cập nhật |
| created_at | datetime | Ngày tạo |
| updated_at | datetime | Ngày cập nhật |
| deleted_at | datetime | Xóa mềm |

### 33.9. `genealogy_events`

Lưu sự kiện thuộc phạm vi Gia phả.

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| genealogy_id | bigint unsigned | FK genealogies |
| title | varchar(200) | Tên sự kiện |
| description | text | Mô tả |
| event_type | varchar(50) | KHUYEN_HOC, TAO_MO, OTHER |
| event_date | date | Ngày diễn ra |
| location | varchar(255) | Địa điểm |
| created_by | bigint unsigned | Người tạo |
| created_at | datetime | Ngày tạo |
| updated_at | datetime | Ngày cập nhật |
| deleted_at | datetime | Xóa mềm |

### 33.10. `genealogy_person_merge_histories`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| genealogy_id | bigint unsigned | FK genealogies |
| source_person_id | bigint unsigned | Hồ sơ được gộp |
| target_person_id | bigint unsigned | Hồ sơ chính |
| merged_by | bigint unsigned | Người thực hiện |
| merge_snapshot | json | Dữ liệu trước khi gộp |
| created_at | datetime | Thời điểm |

---

## 34. Nhóm bảng biểu quyết Gia phả

### 34.1. `genealogy_votes`

Lưu một phiên biểu quyết.

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| genealogy_id | bigint unsigned | FK genealogies |
| vote_type | varchar(30) | DELETE_BRANCH, DELETE_GENEALOGY |
| target_branch_id | bigint unsigned | Nhánh được chọn |
| opened_by | bigint unsigned | Người mở |
| duration_days | int | 1, 3 hoặc 7 |
| starts_at | datetime | Bắt đầu |
| ends_at | datetime | Kết thúc |
| status | varchar(20) | OPEN, PASSED, REJECTED, EXPIRED, CANCELLED |
| total_families_snapshot | int | Tổng Family lúc mở |
| required_participation | int | Số Family tối thiểu tham gia |
| yes_count | int | Số phiếu đồng ý |
| no_count | int | Số phiếu không đồng ý |
| result_at | datetime | Thời điểm chốt |
| created_at | datetime | Ngày tạo |

`target_branch_id` tham chiếu đến bảng nhánh nếu hệ thống triển khai nhánh như một thực thể riêng. Nếu nhánh chỉ là tập hồ sơ được xác định từ cây, cần lưu snapshot danh sách hồ sơ và quan hệ mục tiêu để đảm bảo kết quả biểu quyết không bị thay đổi sau khi mở.

### 34.2. `genealogy_vote_electorates`

Snapshot các Family có quyền bỏ phiếu khi phiên bắt đầu.

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| vote_id | bigint unsigned | FK genealogy_votes |
| genealogy_family_id | bigint unsigned | Family liên kết tại thời điểm mở |
| family_id | bigint unsigned | Family |
| representative_user_id | bigint unsigned | ADMIN đại diện tại thời điểm mở |
| created_at | datetime | Ngày tạo |

Unique `(vote_id, family_id)`.

### 34.3. `genealogy_vote_ballots`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| vote_id | bigint unsigned | FK genealogy_votes |
| family_id | bigint unsigned | Family bỏ phiếu |
| representative_user_id | bigint unsigned | Người đại diện bỏ phiếu |
| choice | varchar(10) | YES, NO |
| reason | text | Lý do |
| voted_at | datetime | Thời điểm bỏ phiếu |

Ràng buộc:
- Unique `(vote_id, family_id)`.
- Mỗi Family chỉ được bỏ một phiếu.
- Người bỏ phiếu phải là ADMIN đại diện hợp lệ tại thời điểm bỏ phiếu, theo snapshot và chính sách thay đổi đại diện.
- OWNER Genealogy không có phiếu cá nhân.

### 34.4. Quy tắc tính biểu quyết

Xóa nhánh:

`required_participation = ceil(total_families_snapshot * 2 / 3)`

Điều kiện thông qua:

- Số phiếu đã bỏ đạt ngưỡng tham gia.
- Số phiếu YES lớn hơn số phiếu NO.
- Phiên còn trong thời hạn hoặc được chốt theo quy tắc đã cấu hình.

Xóa toàn bộ Gia phả:

- Tất cả Family trong snapshot phải bỏ phiếu YES.
- Chỉ một phiếu NO hoặc thiếu phiếu khi hết hạn cũng khiến đề xuất không đạt.

### 34.5. Xử lý biến động Family trong lúc biểu quyết

Danh sách cử tri phải được snapshot tại lúc mở phiên.

- Family mới liên kết không được thêm vào phiên đang chạy.
- Không tự giảm mẫu số khi Family ngắt liên kết.
- Nếu biến động khiến phiên không còn điều kiện hợp lệ, hệ thống phải hủy hoặc tạm dừng theo chính sách được công bố.
- Ghi Audit Log cho mọi lần hủy hoặc tạm dừng.

---

## 35. Nhóm bảng thùng rác

### 35.1. `genealogy_trash_items`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| genealogy_id | bigint unsigned | Gia phả |
| entity_type | varchar(50) | PERSON, NOTE, BRANCH |
| entity_id | bigint unsigned | ID dữ liệu gốc |
| deleted_by | bigint unsigned | Người xóa |
| delete_reason | text | Lý do |
| snapshot_data | json | Snapshot trước khi xóa |
| deleted_at | datetime | Thời điểm xóa |
| restored_by | bigint unsigned | Người khôi phục |
| restored_at | datetime | Thời điểm khôi phục |
| permanently_deleted_at | datetime | Xóa vĩnh viễn |

Snapshot giúp khôi phục các quan hệ và nội dung liên quan.

Không nên dùng `entity_id` làm khóa ngoại trực tiếp đến nhiều bảng khác nhau vì MySQL không hỗ trợ polymorphic foreign key. Tầng nghiệp vụ phải kiểm tra loại dữ liệu và sự tồn tại của đối tượng.

---

## 36. Nhóm bảng quản lý OWNER Genealogy

### 36.1. `genealogy_owner_histories`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| genealogy_id | bigint unsigned | FK genealogies |
| old_owner_id | bigint unsigned | OWNER cũ |
| new_owner_id | bigint unsigned | OWNER mới |
| transfer_type | varchar(30) | VOLUNTARY, SUCCESSION, ELECTION |
| approved_by | bigint unsigned | Người xác nhận |
| reason | text | Lý do |
| created_at | datetime | Thời điểm |

### 36.2. `genealogy_succession_requests`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| genealogy_id | bigint unsigned | FK genealogies |
| current_owner_id | bigint unsigned | OWNER hiện tại |
| candidate_user_id | bigint unsigned | Người kế nhiệm |
| requested_by | bigint unsigned | Người khởi tạo |
| reason | text | Lý do |
| status | varchar(20) | PENDING, APPROVED, REJECTED, CANCELLED |
| created_at | datetime | Ngày tạo |
| resolved_at | datetime | Ngày xử lý |

Quy tắc:
- OWNER có thể tự nguyện chuyển quyền.
- Nếu chỉ có một ADMIN đại diện Family đủ điều kiện thì người đó có thể tiếp quản sau xác nhận.
- Nếu có từ hai ADMIN đủ điều kiện thì tổ chức lựa chọn/bầu người tiếp quản.
- Nếu không có ADMIN đủ điều kiện thì áp dụng quy trình kế nhiệm mở rộng cho thành viên trưởng thành của Family đang liên kết.
- Không tự động chuyển OWNER chỉ vì tài khoản không hoạt động nếu chưa có điều kiện xác minh và quy trình thông báo.

---

## 37. Nhóm bảng thông báo và Audit Log

### 37.1. `notifications`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| user_id | bigint unsigned | Người nhận |
| title | varchar(200) | Tiêu đề |
| content | text | Nội dung |
| type | varchar(50) | Loại thông báo |
| reference_type | varchar(50) | Loại đối tượng |
| reference_id | bigint unsigned | ID đối tượng |
| is_read | boolean | Đã đọc |
| read_at | datetime | Thời điểm đọc |
| created_at | datetime | Ngày tạo |

### 37.2. `audit_logs`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| id | bigint unsigned | PK |
| actor_user_id | bigint unsigned | Người thực hiện (nullable nếu sự kiện đăng nhập thất bại không xác định được tài khoản) |
| scope_type | varchar(30) | `USER`, `FAMILY`, `GENEALOGY` |
| scope_id | bigint unsigned | ID phạm vi (nullable nếu `scope_type = 'USER'` nhưng chưa xác định được user) |
| action | varchar(100) | Hành động |
| entity_type | varchar(100) | Loại đối tượng |
| entity_id | bigint unsigned | ID đối tượng (nullable nếu chưa tạo đối tượng) |
| before_data | json | Dữ liệu trước |
| after_data | json | Dữ liệu sau |
| reason | text | Lý do |
| result | varchar(20) | `SUCCESS`, `FAILED`, `BLOCKED` |
| created_at | datetime(3) | Thời điểm |

Audit Log không nên lưu mật khẩu, token, dữ liệu xác thực hoặc thông tin nhạy cảm không cần thiết.

Nếu tài khoản bị xóa, chính sách lưu trữ Audit Log phải tránh tiếp tục lưu thông tin nhận diện không còn được phép lưu.

---

# PHẦN VIII. QUAN HỆ GIỮA CÁC BẢNG

## 38. Sơ đồ quan hệ tổng quát

### 38.1. Tài khoản, Xác thực và Family

- `users` 1-N `auth_identities`
- `users` 1-N `email_verification_tokens`
- `users` 1-N `password_reset_tokens`
- `users` 1-N `user_sessions`
- `users` 1-N `login_history`
- `user_sessions` 1-N `login_history`
- `users` 1-N `family_members`
- `families` 1-N `family_members`
- `families` 1-N `family_invitations`
- `families` 1-N `family_budgets`
- `families` 1-N `finance_transactions`
- `families` 1-N `family_events`
- `families` 1-N `family_tasks`

### 38.2. Tài chính

- `finance_categories` 1-N `finance_transactions`
- `finance_transactions` 1-N `transaction_contributors`
- `users` 1-N `transaction_contributors`
- `families` 1-N `savings_goals`

### 38.3. Ký ức

- `users` 1-N `memories`
- `memory_albums` 1-N `memories`
- `memory_albums` N-N `media_files` thông qua `album_media`
- `memories` N-N `media_files` thông qua `memory_media`
- `memories` N-N `users` thông qua `memory_custom_viewers`

### 38.4. Gia phả

- `genealogies` N-N `families` thông qua `genealogy_families`
- `genealogy_families` 1-N `genealogy_family_members`
- `genealogies` 1-N `genealogy_persons`
- `genealogy_persons` 1-N `genealogy_notes`
- `genealogy_persons` liên kết với nhau qua `genealogy_relationships`
- `genealogies` 1-N `genealogy_events`

### 38.5. Biểu quyết

- `genealogies` 1-N `genealogy_votes`
- `genealogy_votes` 1-N `genealogy_vote_electorates`
- `genealogy_votes` 1-N `genealogy_vote_ballots`

---

# PHẦN IX. QUY TẮC TOÀN VẸN VÀ RÀNG BUỘC CSDL

## 39. Ràng buộc quan trọng

### 39.1. Family

- Một Family có một OWNER đang hoạt động.
- Không cho phép hai OWNER cùng tồn tại.
- Không cho phép một người có hai membership đang hoạt động trong cùng Family.
- Không cho phép giải tán Family nếu người thao tác không phải OWNER.

### 39.2. Tài chính

- `amount > 0`.
- `limit_amount > 0`.
- Danh mục phải cùng Family hoặc là danh mục SYSTEM hợp lệ.
- Giao dịch phải thuộc Family hợp lệ.
- Không cho phép sửa giao dịch nếu người thao tác không có quyền.
- Không tính giao dịch đã xóa hoặc hủy vào thống kê.

### 39.3. Ký ức

- PRIVATE chỉ người tạo được truy cập.
- FAMILY phải có Family hợp lệ.
- GENEALOGY phải có Gia phả hợp lệ.
- CUSTOM phải có danh sách người được cấp quyền.
- Không cho phép người không có quyền xem media riêng tư bằng cách truy cập trực tiếp URL.

### 39.4. Gia phả

- Một Gia phả có một OWNER hiện tại.
- Một Family chỉ có một ADMIN đại diện trong từng Gia phả.
- Một Family chỉ có một liên kết ACTIVE với cùng Gia phả.
- EDITOR phải đủ 18 tuổi.
- VIEWER dưới 18 tuổi.
- Không cho phép thành viên Family chưa liên kết sửa cây.
- Không cho phép tạo quan hệ gây vòng lặp.
- Không cho phép một Family bỏ nhiều phiếu trong cùng phiên.

### 39.5. Biểu quyết

- Snapshot cử tri phải được tạo trong transaction khi mở phiếu.
- Mỗi Family chỉ có một ballot.
- Ballot phải thuộc electorate của phiên.
- Không cho phép bỏ phiếu sau thời hạn.
- Kết quả phải được chốt theo đúng quy tắc.
- OWNER không được tự ghi đè kết quả.

### 39.6. Xác thực, phiên và lịch sử đăng nhập

- `users.email` chuẩn hóa và duy nhất; `users.password_hash` chỉ được `NULL` với tài khoản OAuth-only.
- Mỗi danh tính Google `(provider, provider_subject)` chỉ liên kết tối đa một tài khoản; mỗi tài khoản liên kết tối đa một danh tính cho mỗi provider.
- Không cho phép hủy liên kết phương thức đăng nhập cuối cùng nếu tài khoản chưa có mật khẩu.
- `email_verification_tokens` và `password_reset_tokens` chỉ lưu hash, có `expires_at` và chỉ được sử dụng một lần (`used_at`).
- `user_sessions` chỉ lưu hash Refresh Token, không lưu token dạng thô; khi đăng xuất hoặc thu hồi (`revoked_at IS NOT NULL`), Refresh Token lập tức mất hiệu lực.
- Phát hiện tái sử dụng Refresh Token đã xoay vòng (`previous_refresh_token_hash`) phải thu hồi toàn bộ chuỗi phiên cùng `token_family_id`.
- Tạo phiên (`user_sessions`) và ghi lịch sử thành công (`login_history`) phải nằm trong cùng transaction; lịch sử không bị xóa khi phiên bị thu hồi hoặc hết hạn.
- Chủ tài khoản chỉ truy cập được `user_sessions` và `login_history` của chính mình; mọi truy cập chéo tài khoản đều bị từ chối ở backend.

---

# PHẦN X. CÁC LUỒNG NGHIỆP VỤ QUAN TRỌNG

## 40. Luồng tạo Family

1. Người dùng đăng nhập.
2. Chọn tạo Family.
3. Nhập thông tin.
4. Backend tạo bản ghi `families`.
5. Backend tạo `family_members` với role OWNER.
6. Backend tạo `family_settings`.
7. Ghi Audit Log.
8. Trả kết quả.

Toàn bộ bước 4–7 cần thực hiện trong một transaction.

## 41. Luồng tạo Gia phả

1. Người dùng chọn Family.
2. Backend kiểm tra người dùng là bố/mẹ chủ Family theo tư cách đã được xác nhận.
3. Tạo `genealogies`.
4. Tạo `genealogy_families`.
5. Gán người đại diện Family.
6. Tạo `genealogy_family_members`.
7. Cấp EDITOR/VIEWER theo tuổi.
8. Ghi Audit Log.

Không được mặc định người tạo Family là người tạo Gia phả nếu họ không phải chủ Family theo quy tắc sản phẩm.

## 42. Luồng Family xin liên kết Gia phả

1. Người đại diện Family gửi yêu cầu.
2. Tạo `genealogy_link_requests`.
3. Trạng thái PENDING.
4. OWNER hoặc ADMIN được phân công duyệt.
5. Nếu chấp nhận:
   - Tạo `genealogy_families`.
   - Tạo membership Gia phả.
   - Gán quyền theo tuổi.
   - Cập nhật yêu cầu thành APPROVED.
6. Gửi thông báo.
7. Ghi Audit Log.

Các bước thay đổi trạng thái và tạo liên kết phải nằm trong transaction.

## 43. Luồng xóa nhánh

1. Người có quyền chọn nhánh.
2. Backend kiểm tra số Family liên kết.
3. Nếu chỉ một Family:
   - OWNER xác nhận.
   - Đưa nhánh vào thùng rác.
4. Nếu có từ hai Family:
   - Tạo phiên biểu quyết.
   - Snapshot Family và ADMIN đại diện.
   - Gửi thông báo.
5. Các Family bỏ phiếu.
6. Khi hết hạn, hệ thống tính kết quả.
7. Nếu đạt:
   - Đưa nhánh vào thùng rác.
8. Nếu không đạt:
   - Hủy đề xuất.
9. Ghi Audit Log.

## 44. Luồng OWNER Genealogy kế nhiệm

1. Xác định lý do chuyển giao.
2. Kiểm tra các Family còn liên kết.
3. Xác định các ADMIN đại diện đủ điều kiện.
4. Nếu chỉ có một người phù hợp, yêu cầu xác nhận.
5. Nếu có nhiều người phù hợp, tổ chức lựa chọn theo quy tắc.
6. Cập nhật `genealogies.owner_user_id`.
7. Ghi `genealogy_owner_histories`.
8. Gửi thông báo.
9. Ghi Audit Log.

---

# PHẦN XI. KIẾN TRÚC KỸ THUẬT ĐỀ XUẤT

## 45. Kiến trúc tổng thể

Đối với giai đoạn đầu, nên dùng Modular Monolith thay vì tách Microservices ngay lập tức.

Các module backend:

- Auth Module.
- User Module.
- Family Module.
- Finance Module.
- Calendar Module.
- Task Module.
- Memory Module.
- Media Module.
- Genealogy Module.
- Notification Module.
- Audit Module.

Mỗi module có:
- Controller.
- Service.
- Repository.
- Entity.
- DTO.
- Mapper.
- Exception/Validation.

Các module có thể tách thành Microservices sau khi có nhu cầu triển khai và mở rộng thực tế.

## 46. Công nghệ đề xuất

| Thành phần | Công nghệ |
|---|---|
| Frontend | React + Vite |
| UI | Tailwind CSS |
| Backend | Spring Boot |
| ORM | Spring Data JPA / Hibernate |
| Database | MySQL 8 |
| Authentication | Spring Security + JWT |
| Media Storage | S3-compatible Object Storage |
| Cache | Redis khi cần |
| API Documentation | OpenAPI / Swagger |
| Deployment | Docker |
| Reverse Proxy | Nginx |

### 46.1. Đặc tả API phân hệ Authentication

Toàn bộ API Authentication tuân thủ quy ước REST JSON của Spring Boot, truyền tải qua HTTPS, sử dụng Access Token (JWT Bearer) cho các endpoint cần xác thực và trả lỗi theo định dạng chuẩn (`timestamp`, `status`, `errorCode`, `message`, `details`).

#### 1. `POST /api/auth/register`
- **Xác thực:** Public.
- **Request Body:** `{ "email": "string", "password": "string", "fullName": "string" }`
- **Validation:** `email` đúng định dạng, tối đa 255 ký tự; `fullName` 1–150 ký tự; `password` 8–128 ký tự đạt độ mạnh (chữ hoa, chữ thường, số, ký tự đặc biệt).
- **Response (`201 Created`):** `{ "userId": 1, "email": "user@example.com", "emailVerified": false, "message": "Đăng ký thành công. Vui lòng kiểm tra email để xác minh tài khoản." }`
- **HTTP Status & Lỗi:** `400` (validation lỗi / mật khẩu yếu), `409` (email đã tồn tại — hoặc `202` với thông điệp chung nếu bật chế độ chống dò email nghiêm ngặt), `429` (vượt rate limit).
- **Bảo mật:** Chuẩn hóa email, băm mật khẩu bằng BCrypt/Argon2, tạo `email_verification_tokens` (chỉ lưu hash), ghi `audit_logs` (`AUTH_REGISTER`), không trả `password_hash` hay token xác minh trong response.

#### 2. `POST /api/auth/verify-email`
- **Xác thực:** Public.
- **Request Body:** `{ "email": "string (tùy chọn nếu dùng link token)", "token": "string (OTP hoặc verification token)" }`
- **Validation:** `token` bắt buộc; kiểm tra `token_hash`, `used_at IS NULL`, `expires_at > now()`, `failed_attempts < maxAttempts`.
- **Response (`200 OK`):** `{ "verified": true, "emailVerifiedAt": "2026-12-16T10:00:00.000Z" }`
- **HTTP Status & Lỗi:** `400` (token sai/hết hạn/đã sử dụng/quá số lần thử), `429` (quá giới hạn tần suất).
- **Bảo mật:** So khớp hash hằng thời gian, cập nhật `users.email_verified_at` và `used_at` trong cùng transaction, ghi `audit_logs` (`AUTH_EMAIL_VERIFIED`).

#### 3. `POST /api/auth/resend-verification`
- **Xác thực:** Public.
- **Request Body:** `{ "email": "string" }`
- **Validation:** `email` đúng định dạng; kiểm tra cooldown (ví dụ 60 giây) và hạn mức ngày.
- **Response (`200 OK`):** `{ "message": "Nếu tài khoản tồn tại và chưa xác minh, email xác minh mới đã được gửi." }`
- **HTTP Status & Lỗi:** `400` (email không hợp lệ), `429` (chưa hết cooldown hoặc vượt hạn mức ngày).
- **Bảo mật:** Vô hiệu hóa token xác minh cũ chưa dùng của user trước khi phát hành token mới; không tiết lộ trạng thái tồn tại của email.

#### 4. `POST /api/auth/login`
- **Xác thực:** Public.
- **Request Body:** `{ "email": "string", "password": "string", "deviceId": "string?", "deviceName": "string?", "location": { "latitude": 10.76, "longitude": 106.66, "consentGranted": true }? }`
- **Validation:** `email`, `password` bắt buộc; `location` chỉ chấp nhận khi `consentGranted = true` và tọa độ hợp lệ (`-90..90`, `-180..180`).
- **Response (`200 OK`):** `{ "accessToken": "<jwt>", "expiresIn": 900, "refreshToken": "<token hoặc HttpOnly cookie>", "sessionId": 101, "user": { "id": 1, "email": "...", "fullName": "...", "avatarUrl": "..." } }`
- **HTTP Status & Lỗi:** `400` (thiếu/sai định dạng), `401` (`INVALID_CREDENTIALS` — thông báo chung cho cả sai email/sai mật khẩu/tài khoản OAuth-only), `403` (`EMAIL_NOT_VERIFIED`, `ACCOUNT_LOCKED`), `423` (`ACCOUNT_TEMP_LOCKED` kèm `lockedUntil`), `429` (`RATE_LIMITED`).
- **Bảo mật:** Kiểm tra rate limit và `locked_until`; ghi `login_history` cho mọi kết quả (`SUCCESS`/`FAILED`/`BLOCKED`); khi thành công tạo `user_sessions` + `login_history` + `audit_logs` trong cùng transaction; kiểm tra thiết bị mới/vị trí bất thường để tạo `notifications`.

#### 5. `POST /api/auth/google`
- **Xác thực:** Public.
- **Request Body:** `{ "idToken": "string", "nonce": "string?", "deviceId": "string?", "deviceName": "string?", "location": { "latitude": number, "longitude": number, "consentGranted": boolean }? }`
- **Validation:** `idToken` bắt buộc; Backend xác minh chữ ký JWKS, `iss`, `aud`, `exp`, `nonce` (nếu áp dụng) và lấy `sub`, `email`, `email_verified`, `name`, `picture` từ payload đã xác minh.
- **Response (`200 OK` / `201 Created`):** Giống `POST /api/auth/login`, kèm `"isNewUser": true|false`.
- **HTTP Status & Lỗi:** `400` (thiếu token), `401` (`GOOGLE_TOKEN_INVALID`), `403` (`ACCOUNT_LOCKED`), `409` (`EMAIL_COLLISION_REQUIRES_LINK` — email trùng tài khoản hiện có, không tự động gộp), `429` (`RATE_LIMITED`).
- **Bảo mật:** Định danh hoàn toàn theo `(GOOGLE, sub)`; không lưu Google access/refresh token; ghi `login_history` (`login_method = 'GOOGLE'`) và `audit_logs`.

#### 6. `POST /api/auth/refresh`
- **Xác thực:** Refresh Token hợp lệ (body hoặc `HttpOnly` Secure Cookie).
- **Request Body:** `{ "refreshToken": "string" }` *(nếu không gửi qua cookie)*.
- **Validation:** Refresh Token bắt buộc; kiểm tra `refresh_token_hash`, `revoked_at IS NULL`, `expires_at > now()`, `users.status = 'ACTIVE'`.
- **Response (`200 OK`):** `{ "accessToken": "<new-jwt>", "expiresIn": 900, "refreshToken": "<new-refresh-token>", "sessionId": 101 }`
- **HTTP Status & Lỗi:** `401` (`INVALID_REFRESH_TOKEN`, `SESSION_REVOKED`, `SESSION_EXPIRED`, `TOKEN_REUSE_DETECTED`), `403` (`ACCOUNT_LOCKED`).
- **Bảo mật:** Thực hiện **Refresh Token Rotation** trong transaction; nếu hash trùng `previous_refresh_token_hash` lập tức thu hồi toàn bộ phiên cùng `token_family_id`, ghi `audit_logs` (`AUTH_REFRESH_TOKEN_REUSE_DETECTED`) và gửi cảnh báo bất thường.

#### 7. `POST /api/auth/logout`
- **Xác thực:** Bearer Access Token (JWT) thuộc phiên hiện tại.
- **Request Body:** `{}` *(tùy chọn kèm `refreshToken`)*.
- **Response (`204 No Content`):** Không có body.
- **HTTP Status & Lỗi:** `401` (chưa xác thực).
- **Bảo mật:** Cập nhật `logged_out_at = now()`, `revoked_at = now()`, `revoked_reason = 'LOGOUT'` cho phiên hiện tại; xóa Refresh Token cookie nếu dùng cookie; giữ nguyên `login_history`; ghi `audit_logs` (`AUTH_LOGOUT`).

#### 8. `POST /api/auth/logout-all`
- **Xác thực:** Bearer Access Token (JWT).
- **Request Body:** `{ "includeCurrentSession": false }` *(mặc định `false`: đăng xuất tất cả thiết bị khác và giữ phiên hiện tại; `true`: đăng xuất cả phiên hiện tại)*.
- **Response (`200 OK`):** `{ "revokedSessionsCount": 3 }`
- **HTTP Status & Lỗi:** `401` (chưa xác thực).
- **Bảo mật:** Chỉ cập nhật các phiên thuộc `currentUser.id` đang hoạt động (`revoked_at IS NULL`), đặt `revoked_at = now()`, `revoked_reason = 'LOGOUT_ALL'`, ghi `audit_logs` (`AUTH_LOGOUT_ALL`).

#### 9. `POST /api/auth/forgot-password`
- **Xác thực:** Public.
- **Request Body:** `{ "email": "string" }`
- **Validation:** `email` đúng định dạng.
- **Response (`200 OK`):** `{ "message": "Nếu email tồn tại trong hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi." }`
- **HTTP Status & Lỗi:** `400` (email sai định dạng), `429` (vượt rate limit).
- **Bảo mật:** Không tiết lộ email tồn tại hay không; tạo `password_reset_tokens` (chỉ lưu `token_hash`, thời hạn ngắn), vô hiệu hóa token cũ chưa dùng, ghi `audit_logs` (`AUTH_PASSWORD_RESET_REQUESTED`).

#### 10. `POST /api/auth/reset-password`
- **Xác thực:** Public (xác thực qua reset token dùng một lần).
- **Request Body:** `{ "token": "string", "newPassword": "string" }`
- **Validation:** `token` bắt buộc; `newPassword` đạt quy tắc độ mạnh mật khẩu.
- **Response (`200 OK`):** `{ "message": "Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại." }`
- **HTTP Status & Lỗi:** `400` (`INVALID_OR_EXPIRED_TOKEN`, `WEAK_PASSWORD`), `429` (`RATE_LIMITED`).
- **Bảo mật:** Trong cùng transaction: đánh dấu `password_reset_tokens.used_at = now()`, cập nhật `users.password_hash`, reset `failed_login_attempts = 0`, `locked_until = NULL`, thu hồi toàn bộ `user_sessions` đang hoạt động (`revoked_reason = 'PASSWORD_RESET'`), ghi `audit_logs` (`AUTH_PASSWORD_RESET_COMPLETED`).

#### 11. `POST /api/auth/change-password`
- **Xác thực:** Bearer Access Token (JWT).
- **Request Body:** `{ "currentPassword": "string? (bắt buộc nếu đã có mật khẩu)", "newPassword": "string", "revokeOtherSessions": true }`
- **Validation:** `newPassword` đạt độ mạnh và khác mật khẩu hiện tại; đối chiếu `currentPassword` nếu `users.password_hash IS NOT NULL`.
- **Response (`200 OK`):** `{ "message": "Đổi mật khẩu thành công.", "revokedOtherSessionsCount": 2 }`
- **HTTP Status & Lỗi:** `400` (`INVALID_CURRENT_PASSWORD`, `WEAK_PASSWORD`, `SAME_AS_OLD_PASSWORD`), `401` (chưa xác thực).
- **Bảo mật:** Cập nhật `password_hash`, tùy chọn thu hồi tất cả phiên khác (`revoked_reason = 'PASSWORD_CHANGE'`), ghi `audit_logs` (`AUTH_PASSWORD_CHANGED`).

#### 12. `POST /api/auth/google/link`
- **Xác thực:** Bearer Access Token (JWT).
- **Request Body:** `{ "idToken": "string", "nonce": "string?" }`
- **Validation:** Backend xác minh đầy đủ Google ID Token; kiểm tra `currentUser` chưa liên kết Google và `(GOOGLE, sub)` chưa thuộc về tài khoản nào khác.
- **Response (`200 OK`):** `{ "provider": "GOOGLE", "providerEmail": "user@gmail.com", "linkedAt": "2026-12-16T10:00:00.000Z" }`
- **HTTP Status & Lỗi:** `400` (`GOOGLE_TOKEN_INVALID`), `401` (chưa xác thực), `409` (`GOOGLE_ALREADY_LINKED_TO_OTHER_USER`, `USER_ALREADY_LINKED_GOOGLE`).
- **Bảo mật:** Lưu `(GOOGLE, sub)` vào `auth_identities`; không lưu Google access/refresh token; ghi `audit_logs` (`AUTH_GOOGLE_LINKED`).

#### 13. `DELETE /api/auth/google/unlink`
- **Xác thực:** Bearer Access Token (JWT).
- **Request Body:** Không có.
- **Response (`204 No Content`):** Không có body.
- **HTTP Status & Lỗi:** `400` (`CANNOT_UNLINK_LAST_AUTH_METHOD` nếu `users.password_hash IS NULL`), `401` (chưa xác thực), `404` (`GOOGLE_IDENTITY_NOT_FOUND`).
- **Bảo mật:** Kiểm tra tồn tại mật khẩu trước khi xóa bản ghi `auth_identities` trong transaction; ghi `audit_logs` (`AUTH_GOOGLE_UNLINKED`).

#### 14. `GET /api/users/me/sessions`
- **Xác thực:** Bearer Access Token (JWT).
- **Query Params:** `includeRevoked=false` (mặc định chỉ trả phiên đang hoạt động: `revoked_at IS NULL AND expires_at > now()`).
- **Response (`200 OK`):** Danh sách phiên gồm `sessionId`, `isCurrent`, `deviceId`, `deviceName`, `deviceType`, `operatingSystem`, `osVersion`, `browser`, `browserVersion`, `ipAddress`, `location` (`country`, `region`, `city`, `source`, `resolvedAt`), `lastSeenAt`, `createdAt`, `expiresAt`.
- **HTTP Status & Lỗi:** `401` (chưa xác thực).
- **Bảo mật:** Chỉ truy vấn `WHERE user_id = currentUser.id`; tuyệt đối không trả `refresh_token_hash` hay `previous_refresh_token_hash`.

#### 15. `DELETE /api/users/me/sessions/{sessionId}`
- **Xác thực:** Bearer Access Token (JWT).
- **Path Params:** `sessionId` (`bigint unsigned`).
- **Response (`204 No Content`):** Không có body.
- **HTTP Status & Lỗi:** `401` (chưa xác thực), `404` (không tìm thấy phiên hoặc phiên không thuộc `currentUser.id` — không trả `403` để tránh lộ tồn tại ID phiên của người khác).
- **Bảo mật:** Bắt buộc kiểm tra `session.user_id == currentUser.id` ở backend; đặt `revoked_at = now()`, `revoked_reason = 'REMOTE_REVOKE'` (hoặc `'LOGOUT'` nếu là phiên hiện tại); ghi `audit_logs` (`AUTH_SESSION_REVOKED`).

#### 16. `GET /api/users/me/login-history`
- **Xác thực:** Bearer Access Token (JWT).
- **Query Params:** `page` (mặc định `0`), `size` (mặc định `20`, tối đa `100`), `outcome` (`SUCCESS|FAILED|BLOCKED`), `loginMethod` (`PASSWORD|GOOGLE`), `from` (UTC ISO-8601), `to` (UTC ISO-8601).
- **Response (`200 OK`):** Kết quả phân trang gồm `items[]` (`id`, `sessionId`, `loginMethod`, `outcome`, `failureReason`, `deviceName`, `deviceType`, `operatingSystem`, `osVersion`, `browser`, `browserVersion`, `ipAddress`, `location` (`country`, `region`, `city`, `latitude`, `longitude`, `source`, `resolvedAt`), `isSuspicious`, `suspiciousReason`, `occurredAt`), `page`, `size`, `totalElements`, `totalPages`.
- **HTTP Status & Lỗi:** `400` (tham số lọc/phân trang không hợp lệ), `401` (chưa xác thực).
- **Bảo mật:** Chỉ truy vấn `WHERE user_id = currentUser.id`; OWNER/ADMIN Family hoặc Gia phả không có endpoint nào truy cập lịch sử đăng nhập của tài khoản khác.

---

# PHẦN XII. PHÂN CHIA PHIÊN BẢN

## 47. MVP – Phiên bản đầu

Mục tiêu: có thể sử dụng được các chức năng cốt lõi, có phân quyền và bảo vệ dữ liệu.

| Nhóm | Chức năng |
|---|---|
| Tài khoản | Đăng ký và đăng nhập bằng Email/Mật khẩu hoặc Google, xác thực email, quên/đặt lại mật khẩu, liên kết/hủy liên kết Google, quản lý phiên và thiết bị, lịch sử đăng nhập, hồ sơ |
| Family | Tạo Family, thành viên, lời mời, vai trò |
| Finance | Danh mục, giao dịch, ngân sách, mục tiêu |
| Calendar | Lịch và sự kiện |
| Tasks | Công việc gia đình cơ bản |
| Memories | Tạo ký ức và phạm vi chia sẻ |
| Albums | Tạo Album, tải ảnh |
| Genealogy | Tạo cây, thêm người, quan hệ |
| Governance | Liên kết Family, phân quyền |
| Voting | Xóa nhánh, xóa Gia phả |
| System | Thông báo, Audit Log, thùng rác |

## 48. Phiên bản mở rộng

- Video và tối ưu media.
- Xuất Gia phả.
- Quản lý tài sản.
- Quản lý giấy tờ.
- Digital Legacy.
- Tìm kiếm nâng cao.
- Trợ lý AI.
- Báo cáo nâng cao.
- Thống kê và phân tích dữ liệu gia đình.

---

# PHẦN XIII. CÁC QUYẾT ĐỊNH CHÍNH SÁCH ĐÃ CHỐT & CÒN MỞ

> **Cập nhật 2026-12-17:** 10 quyết định chính sách sản phẩm cốt lõi (P1–P10) đã được **chốt chính thức** và đồng bộ vào `database/migrations/001_policy_decisions_1_to_10.sql`, `docs/rbac-matrix.md` và `AGENTS.md` mục 9.

## 49. Quyền Family (Đã chốt)

1. **[ĐÃ CHỐT — P1] Giới hạn `OWNER` và `ADMIN` Family:** Mỗi Family có **tối đa 1 `OWNER` và tối đa 1 `ADMIN`** (một người có thể kiêm cả hai thông qua cờ `family_members.is_admin`). `ADMIN` được phép **mời/duyệt thành viên** và được phép **nhường (`transfer`)** quyền `ADMIN` cho thành viên khác đang hoạt động trong Family; **không được bổ nhiệm thêm `ADMIN` mới**.
2. **[ĐÃ CHỐT — P2] Người đại diện Family trong Gia phả:** Không mặc định cha hay mẹ là người đại diện; **người tạo Family / người được chỉ định trước** (`families.default_representative_user_id`) là đại diện mặc định. Việc **đổi người đại diện** bắt buộc có **sự đồng thuận của cả hai bên** (đại diện hiện tại và người được đề xuất) qua `genealogy_representative_change_requests`.

## 50. Quyền Gia phả (Đã chốt)

3. **[ĐÃ CHỐT — P3] Quyền của `EDITOR`:** `EDITOR` trong Gia phả **chỉ có quyền thêm và sửa** (hồ sơ người, ghi chú, quan hệ, sự kiện...); **không có quyền xóa (kể cả xóa mềm)**.
4. **[ĐÃ CHỐT — P9] Quan hệ N–N Family ↔ Gia phả:** Không giới hạn cứng số lượng Gia phả tối đa; một Family có thể liên kết với **nhiều Gia phả** (bên nội, bên ngoại, bên bố mẹ nuôi...). Mỗi liên kết bắt buộc gắn nhãn loại quan hệ (`relationship_label`) và phải được duyệt kết nối theo quy trình đồng thuận.
5. *(Còn mở phụ)* Khi một Family ngắt liên kết, quyền sửa các hồ sơ do Family đó tạo trước đây tiếp tục thuộc về quản trị viên/EDITOR của các Family còn lại trong Gia phả (không xóa dữ liệu đã đóng góp).

## 51. Biểu quyết (Đã chốt)

6. **[ĐÃ CHỐT — P4] Family ngắt kết nối khi biểu quyết đang mở:** Phiếu **chưa bỏ không được tính**; phiếu **đã bỏ giữ nguyên trong snapshot**; bản ghi cử tri (`genealogy_vote_electorates`) được đánh dấu `link_status = 'DISCONNECTED'` kèm `disconnected_at` và ghi log sự kiện `DISCONNECTED` vào `audit_logs`.
7. **[ĐÃ CHỐT — P5] Đóng sớm biểu quyết xóa nhánh:** Phiên xóa nhánh chỉ được đóng sớm khi **kết quả đã không thể đảo ngược** (`> 50%` hoặc `100%` tổng snapshot tùy loại biểu quyết); các trường hợp còn lại chờ đến `ends_at` (deadline).
8. **[ĐÃ CHỐT — P6] Tự động chốt kết quả:** Kết quả biểu quyết được **tự động chốt (`auto_finalized = true`)** ngay khi phiên đóng, không cần `OWNER` bấm xác nhận.
9. **[ĐÃ CHỐT — P10] Tính bất biến của snapshot:** Thay đổi thành viên Family/Gia phả trong khi biểu quyết đang mở **không làm hỏng snapshot**; danh sách cử tri cố định tại thời điểm mở biểu quyết.

## 52. Kế nhiệm (Đã chốt)

10. **[ĐÃ CHỐT — P7] Ngưỡng không hoạt động & kế nhiệm `OWNER Genealogy`:** Ngưỡng không hoạt động là **90 ngày**; hệ thống gửi email nhắc ở các ngày **75, 85 và 90**. Sau 90 ngày không hoạt động, quyền `OWNER` được **chuyển cho `ADMIN` lâu năm nhất** hoặc **mở biểu quyết `OWNER_SUCCESSION`** giữa các Family đang kết nối.

## 53. Dữ liệu và quyền riêng tư

11. **[ĐÃ CHỐT — P8] Thùng rác & quyền khôi phục:** Thùng rác lưu trữ **30 ngày** (`expires_at = deleted_at + 30 days`) trước khi xóa vĩnh viễn. **Người tạo, `ADMIN` hoặc `OWNER`** được phép khôi phục theo đúng phạm vi dữ liệu.
12. **[ĐÃ CHỐT] Xác minh email khi đăng ký:** Sử dụng **mã OTP 6 chữ số** (băm SHA-256, thời hạn 15 phút, tối đa 5 lần sai, cooldown gửi lại 60 giây).
13. **[ĐÃ CHỐT] Ngưỡng khóa tạm & thời hạn token:** Khóa tạm 15 phút sau 5 lần đăng nhập sai liên tiếp; Access Token JWT **1 ngày** (`86400s`), Refresh Token mặc định **3 ngày** (`259200s`), Duy trì đăng nhập **7 ngày** (`604800s`).
14. **[ĐÃ CHỐT] Trùng email khi đăng nhập Google lần đầu:** Không tự động liên kết; người dùng phải đăng nhập bằng phương thức hiện có rồi chủ động liên kết Google trong Cài đặt bảo mật.
15. **[ĐÃ CHỐT — P11] Quy tắc Username (Handle định danh):**
    - Người dùng được tự đặt `username` (ví dụ: `luyendv`) — **duy nhất (`UNIQUE`)**, tự động chuẩn hóa về **chữ thường (`lowercase`)**, chỉ gồm 3–30 ký tự `a-z`, `0-9`, `.`, `_`.
    - **Không dùng làm khóa chính:** mọi liên kết bảng, lịch sử biểu quyết và dữ liệu nghiệp vụ tiếp tục dùng `users.id` (`bigint unsigned`).
    - Cho phép đổi `username` tối đa **1 lần mỗi 30 ngày** (`users.username_changed_at`); việc đổi `username` không làm hỏng dữ liệu hay lịch sử biểu quyết.
16. **[ĐÃ CHỐT — P12] Ba phương thức mời thành viên vào Family / Genealogy** *(không mời chỉ bằng họ tên để tránh trùng người)*:
    - **Mời bằng Email:** Gửi email kèm link/token mời dùng 1 lần, có thời hạn (mặc định 7 ngày). Nếu người nhận chưa có tài khoản thì đăng ký xong sẽ chấp nhận để vào đúng `Family`/`Genealogy`.
    - **Mời bằng Username (`@username`):** Chỉ áp dụng cho tài khoản đã tồn tại. Tra cứu **khớp chính xác** (tuyệt đối không duyệt danh sách toàn bộ người dùng), chỉ hiển thị **Avatar + Tên đầy đủ + `@username`** để xác nhận (không lộ email/SĐT). Người được mời bắt buộc bấm **Chấp nhận (Accept)** mới chính thức tham gia.
    - **Mời bằng Link mời / Mã QR:** `OWNER` hoặc `ADMIN` tạo link mời / mã QR có giới hạn thời gian (`expires_at`), giới hạn số lượt dùng (`max_uses`, tùy chọn) và nút thu hồi (`revoked_at`). Người dùng bấm link hoặc quét QR chỉ tạo **yêu cầu tham gia (`PENDING`)**, bắt buộc qua bước **`OWNER` / `ADMIN` duyệt** mới chính thức vào nhóm.

---

# KẾT LUẬN

HomeTogether cần được xây dựng trên ba miền nghiệp vụ độc lập nhưng có khả năng liên kết:

- **Family:** quản lý thành viên và cuộc sống chung.
- **Memories:** quản lý ký ức theo quyền riêng tư.
- **Genealogy:** quản lý cây gia phả, liên kết nhiều Family và cơ chế quản trị.

Thiết kế cơ sở dữ liệu phải bảo đảm quyền truy cập được kiểm tra theo đúng phạm vi dữ liệu. Đặc biệt, một người có thể có nhiều tư cách nhưng không được vô tình nhận thêm quyền hoặc phiếu biểu quyết chỉ vì đang giữ nhiều vai trò.

Bản thiết kế này là cơ sở để tiếp tục xây dựng ERD, SQL migration, API Specification và triển khai backend. Các điểm ở Phần XIII cần được chốt trước khi xem thiết kế là đặc tả triển khai cuối cùng.