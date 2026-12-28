# HomeTogether – Ma trận RBAC

> Phiên bản tổng hợp theo các quyết định nghiệp vụ hiện có. Family và Genealogy là hai security scope độc lập. Backend phải kiểm tra quyền ở từng API và trên từng tài nguyên; ẩn nút ở frontend không được xem là cơ chế bảo mật.

## 1. Nguyên tắc phân quyền

1. Một người dùng có thể tham gia nhiều Family và nhiều Genealogy.
2. Quyền trong Family không tự động cấp quyền trong Genealogy và ngược lại.
3. `OWNER Family`, `ADMIN Family`, `OWNER Genealogy`, `ADMIN đại diện Genealogy`, `EDITOR`, `VIEWER` là các tư cách khác nhau.
4. Quyền phải được kiểm tra theo `user_id + resource_id + membership/link status + role + resource ownership/visibility`.
5. Các thao tác nhạy cảm phải ghi `audit_logs`; thao tác thay đổi nhiều bảng phải chạy trong transaction.
6. Quyền hiệu lực phải được kiểm tra ở thời điểm thao tác, không chỉ dựa vào role cache cũ.

## 2. Ma trận RBAC – Family

### 2.1. Quyền quản trị Family

| Hành động | OWNER Family | ADMIN Family | MEMBER | VIEWER |
|---|---:|---:|---:|---:|
| Xem thông tin Family | Có | Có | Có | Có |
| Sửa thông tin/cấu hình Family | Có | Theo phạm vi được cấp | Không | Không |
| Mời thành viên vào Family | Có | Có (P1) | Không | Không |
| Duyệt/từ chối thành viên mới | Có | Có (P1) | Không | Không |
| Xóa thành viên khỏi Family | Có | Có (trừ OWNER) | Không | Không |
| Bổ nhiệm thêm ADMIN Family | Không (tối đa 1 ADMIN) | Không | Không | Không |
| Nhường (transfer) quyền ADMIN | Có (nếu đang kiêm ADMIN) | Có (P1) | Không | Không |
| Chuyển OWNER Family | Có | Không | Không | Không |
| Giải tán Family | Có | Không | Không | Không |
| Xem danh sách thành viên | Có | Có | Có | Có |
| Tự rời Family | Không áp dụng; phải chuyển OWNER trước | Có, nếu không phải ADMIN duy nhất | Có | Có |

**Quy tắc đã chốt (P1):** Mỗi Family có **tối đa 1 `OWNER` và tối đa 1 `ADMIN`** (một người có thể kiêm cả hai qua `family_members.is_admin`). `ADMIN` được mời/duyệt thành viên và **nhường (transfer)** quyền `ADMIN` cho người khác trong Family, không được bổ nhiệm thêm `ADMIN` mới.

### 2.2. Quyền tài chính Family

| Hành động | OWNER Family | ADMIN Family | MEMBER | VIEWER |
|---|---:|---:|---:|---:|
| Xem giao dịch | Có | Có | Có | Có |
| Tạo giao dịch | Có | Có | Có | Không |
| Sửa giao dịch do mình tạo | Có | Có | Có | Không |
| Xóa giao dịch do mình tạo | Có | Có | Có | Không |
| Sửa giao dịch do người khác tạo | Có | Có | Không | Không |
| Xóa giao dịch do người khác tạo | Có | Có | Không | Không |
| Quản lý danh mục chung | Có | Có | Không | Không |
| Quản lý ngân sách | Có | Có | Không | Không |
| Quản lý mục tiêu tiết kiệm | Có | Có | Không | Không |
| Xem ngân sách/mục tiêu | Có | Có | Có | Có |
| Ghi nhận người đóng góp/chi trả | Có | Có | Có, trong giao dịch mình tạo | Không |

**Quy tắc dữ liệu tài chính:**
- Giao dịch Family được chia sẻ cho thành viên Family theo quyền xem ở trên.
- `transaction_contributors` chỉ mô tả ai đóng góp/chi trả cho một giao dịch; không phải một giao dịch thu nhập độc lập.
- Nếu khoản đóng góp thực sự làm tăng số dư ngân sách chung, phải ghi nhận một giao dịch `INCOME` riêng; không cộng khoản đóng góp lần thứ hai vào tổng thu.
- Mục tiêu tiết kiệm là kế hoạch/theo dõi tiến độ, không tự động tạo giao dịch thu hoặc chi.

### 2.3. Lịch và công việc Family

| Hành động | OWNER Family | ADMIN Family | MEMBER | VIEWER |
|---|---:|---:|---:|---:|
| Xem sự kiện/lịch chung | Có | Có | Có | Có |
| Tạo sự kiện | Có | Có | Có | Không |
| Sửa/xóa sự kiện do mình tạo | Có | Có | Có | Không |
| Sửa/xóa sự kiện của người khác | Có | Có | Không | Không |
| Xem công việc chung | Có | Có | Có | Có |
| Tạo/giao công việc | Có | Có | Có | Không |
| Cập nhật trạng thái công việc được giao | Có | Có | Có, trong công việc liên quan | Không |
| Sửa/xóa công việc của người khác | Có | Có | Không, trừ khi được giao quyền riêng | Không |

## 3. Ma trận RBAC – Genealogy

### 3.1. Vai trò và điều kiện có quyền

| Vai trò | Ai giữ vai trò? | Phạm vi |
|---|---|---|
| `OWNER Genealogy` | Người tạo Gia phả; mặc định là bố/mẹ chủ Family khởi tạo | Điều phối không gian Gia phả, mời/liên kết Family, quản trị biểu quyết, chuyển giao/kế nhiệm |
| `ADMIN đại diện Genealogy` | Một người đại diện (bố hoặc mẹ chủ Family) của mỗi Family đang liên kết | Đại diện Family, có một phiếu biểu quyết; có thể mời Family khác |
| `EDITOR` | Thành viên từ đủ 18 tuổi thuộc Family đang liên kết | Xem và chỉnh sửa trực tiếp dữ liệu cây Gia phả |
| `VIEWER` | Thành viên dưới 18 tuổi thuộc Family đang liên kết | Chỉ xem dữ liệu Gia phả |

Một Family đang liên kết chỉ có **một người đại diện ADMIN và một lá phiếu**. OWNER Genealogy không có phiếu riêng. Nếu OWNER đồng thời là ADMIN đại diện của một Family thì lá phiếu đó thuộc về Family, không phải phiếu cá nhân bổ sung.

### 3.2. Quyền quản trị và liên kết Family

| Hành động | OWNER Genealogy | ADMIN đại diện | EDITOR | VIEWER |
|---|---:|---:|---:|---:|
| Xem Gia phả | Có | Có | Có | Có |
| Mời Family khác liên kết | Có | Có | Không | Không |
| Gửi yêu cầu liên kết Gia phả | Không áp dụng vai trò này | Có, thay mặt Family mình | Không | Không |
| Duyệt/từ chối yêu cầu liên kết | Có | Có, nếu được phân công | Không | Không |
| Chấp nhận/từ chối lời mời Family | Không áp dụng vai trò này | Có, thay mặt Family mình | Không | Không |
| Quản lý cấu hình không gian Gia phả | Có | Không, trừ quyền được phân công rõ | Không | Không |
| Chuyển giao OWNER | Có | Có thể tham gia ứng cử/tiếp nhận | Có thể đủ điều kiện theo quy tắc kế nhiệm | Không |
| Mở/chốt/điều phối biểu quyết | Có | Không | Không | Không |
| Có phiếu biểu quyết riêng | Không | Không; phiếu thuộc Family đại diện | Không | Không |

**Quy tắc liên kết:** mời trực tiếp phải được chủ Family được mời chấp nhận; yêu cầu liên kết phải được OWNER hoặc ADMIN được phân công duyệt. Quyền Genealogy chỉ phát sinh sau khi liên kết có hiệu lực.

### 3.3. Quyền chỉnh sửa cây Gia phả

| Hành động | OWNER Genealogy | ADMIN đại diện | EDITOR | VIEWER |
|---|---:|---:|---:|---:|
| Xem hồ sơ người | Có | Có | Có | Có |
| Thêm hồ sơ người | Có | Có | Có | Không |
| Sửa hồ sơ người | Có | Có | Có | Không |
| Thêm/sửa quan hệ | Có | Có | Có | Không |
| Thêm/sửa ghi chú | Có | Có | Có | Không |
| Thêm/sửa sự kiện Gia phả | Có | Có | Có | Không |
| Gộp hồ sơ trùng | Có | Có | Có, cần kiểm tra và ghi lịch sử | Không |
| Xóa hồ sơ người | Có, xác nhận và vào thùng rác (30 ngày) | Có, xác nhận và vào thùng rác (30 ngày) | Không (kể cả xóa mềm — P3) | Không |
| Xóa ghi chú | Có, xác nhận và vào thùng rác (30 ngày) | Có, xác nhận và vào thùng rác (30 ngày) | Không (kể cả xóa mềm — P3) | Không |
| Xóa nhánh khi chỉ có 1 Family | OWNER xác nhận | Không | Không | Không |
| Đề xuất biểu quyết xóa nhánh khi có từ 2 Family | Có | Có | Không | Không |
| Bỏ phiếu xóa nhánh | Chỉ nếu đồng thời là ADMIN đại diện của một Family | Có, một phiếu/Family | Không | Không |
| Xóa toàn bộ Gia phả khi có từ 2 Family | Điều phối; không có phiếu riêng | Một phiếu/Family | Không | Không |

**Quy tắc đã chốt (P3):** `EDITOR` chỉ có quyền **thêm và sửa**, **không có quyền xóa (kể cả xóa mềm)**.

### 3.4. Quy tắc biểu quyết

| Nội dung | Xóa nhánh | Xóa toàn bộ Gia phả |
|---|---|---|
| Số Family liên kết | Từ 2 Family | Từ 2 Family |
| Người bỏ phiếu | ADMIN đại diện mỗi Family | ADMIN đại diện mỗi Family |
| Snapshot cử tri | Chụp tại lúc mở phiên | Chụp tại lúc mở phiên |
| Thời hạn | 1, 3 hoặc 7 ngày | 1, 3 hoặc 7 ngày |
| Điều kiện tham gia | Ít nhất `ceil(2N/3)` Family bỏ phiếu | Tất cả Family phải bỏ phiếu đồng ý |
| Điều kiện thông qua | YES > NO và đạt điều kiện tham gia | 100% Family đồng ý |
| Không bỏ phiếu | Không tính là NO nhưng vẫn ảnh hưởng điều kiện tham gia | Không đạt điều kiện 100% |
| Kết quả đạt | Đưa nhánh vào thùng rác | Tách toàn bộ Family khỏi không gian Gia phả; không dùng thùng rác |

Với Gia phả chỉ có một Family:
- Xóa nhánh: OWNER xác nhận rõ hậu quả, sau đó đưa nhánh vào thùng rác.
- Xóa toàn bộ Gia phả: OWNER xác nhận, sau đó giải thể không gian chung và tách Family; không có quy trình biểu quyết liên Family.

### 3.5. Quyền với ký ức

Quyền ký ức phụ thuộc `visibility`, không phụ thuộc đơn thuần vào role Family/Genealogy.

| Visibility | Ai được xem? | Ai được sửa/xóa/ẩn? |
|---|---|---|
| `PRIVATE` | Chỉ người tạo | Chỉ người tạo |
| `FAMILY` | Thành viên Family thuộc phạm vi chia sẻ | Chỉ người tạo; OWNER/ADMIN Family không được can thiệp nội dung của người khác |
| `GENEALOGY` | Thành viên Gia phả thuộc phạm vi chia sẻ | Người tạo và ADMIN Gia phả theo quy tắc quản trị nội dung đã thống nhất |
| `CUSTOM` | Người tạo và người được chỉ định | Chỉ người tạo |

Khi tác giả rời Family:
- Ký ức `FAMILY` vẫn tồn tại trong Family; thành viên còn lại tiếp tục xem theo visibility. Tác giả giữ quyền quản lý nội dung do mình tạo nhưng không còn quyền truy cập toàn bộ Family.
- Ký ức `GENEALOGY` vẫn tồn tại trong Gia phả; ADMIN Gia phả tiếp tục quản lý.
- Ký ức `PRIVATE` và `CUSTOM` không tự động được mở cho quản trị viên.

### 3.6. Quyền truy cập dữ liệu bảo mật tài khoản (Authentication, Phiên & Lịch sử đăng nhập)

Dữ liệu xác thực và bảo mật tài khoản thuộc phạm vi **cá nhân (`USER` scope)**, hoàn toàn tách biệt với phạm vi Family và Gia phả.

| Hành động | Chủ tài khoản (`self`) | OWNER / ADMIN Family | OWNER / ADMIN Genealogy | EDITOR / MEMBER / VIEWER khác |
|---|---:|---:|---:|---:|
| Xem danh sách phiên & thiết bị (`user_sessions`) | Có | Không | Không | Không |
| Xem lịch sử đăng nhập, IP, vị trí (`login_history`) | Có | Không | Không | Không |
| Đăng xuất / thu hồi phiên thiết bị | Có (chỉ phiên của mình) | Không | Không | Không |
| Liên kết / hủy liên kết tài khoản Google | Có (chỉ tài khoản của mình) | Không | Không | Không |
| Đổi mật khẩu / quản lý xác minh email | Có (chỉ tài khoản của mình) | Không | Không | Không |

**Quy tắc bắt buộc:**
- Vai trò quản trị Family hoặc Gia phả **không bao giờ** cấp quyền xem IP, vị trí đăng nhập, thiết bị hoặc lịch sử đăng nhập của thành viên khác.
- Mọi truy vấn API `/api/users/me/sessions` và `/api/users/me/login-history` chỉ được lọc theo `currentUser.id` lấy từ Access Token đã xác thực ở backend.
- Khi thu hồi phiên theo `sessionId` không thuộc `currentUser.id`, backend từ chối và không tiết lộ sự tồn tại của phiên đó.

## 4. Quy tắc thu hồi quyền

| Sự kiện | Hệ quả quyền |
|---|---|
| Thành viên rời Family | Mất quyền truy cập Family và quyền Genealogy phát sinh từ Family đó |
| Family ngắt liên kết Genealogy | Toàn bộ thành viên Family mất quyền Genealogy qua liên kết đó; dữ liệu đã đóng góp không bị xóa |
| Thành viên dưới 18 tuổi đủ 18 | Có thể chuyển thành EDITOR sau khi ngày sinh hợp lệ được xác minh và quyền được cập nhật |
| Thành viên bị xóa khỏi Family | Mất quyền theo Family; không xóa hồ sơ/ghi chú đã đóng góp trên cây |
| Family liên kết lại | Cấp quyền cơ bản theo trạng thái hiện tại; không tự khôi phục đặc quyền cũ nếu chưa được cấp lại |
| Đại diện Family thay đổi | Phiếu và quyền ADMIN đại diện chuyển theo người đại diện mới sau khi xác nhận và cập nhật nguyên tử |
| OWNER Genealogy rời/ngắt Family | Không tự mất OWNER; phải xử lý chuyển giao/kế nhiệm nếu không còn điều kiện quản trị phù hợp |

## 5. Các kiểm tra backend bắt buộc

- Không tin `role`, `family_id`, `genealogy_id` do client tự gửi; lấy từ membership đã xác thực.
- Mỗi request phải xác minh Family/Genealogy đang hoạt động và membership/link chưa bị thu hồi.
- Với thao tác sửa/xóa giao dịch, kiểm tra `created_by` hoặc quyền OWNER/ADMIN.
- Với ký ức, kiểm tra visibility, chủ sở hữu nội dung và phạm vi chia sẻ.
- Với biểu quyết, kiểm tra snapshot electorate; mỗi Family chỉ có một ballot; không cho sửa phiếu sau khi chốt.
- Với liên kết/ngắt liên kết và thay đổi đại diện, khóa bản ghi liên quan và cập nhật trong transaction.
- Với người đủ 18 tuổi, không cấp EDITOR nếu thiếu ngày sinh đáng tin cậy.
- Với dữ liệu bảo mật tài khoản (`user_sessions`, `login_history`, `auth_identities`), luôn kiểm tra `target.user_id == currentUser.id`; từ chối mọi truy cập chéo tài khoản kể cả từ OWNER/ADMIN Family hoặc Gia phả.
- Ghi audit log cho thao tác xác thực nhạy cảm (đăng nhập, thu hồi phiên, liên kết/hủy liên kết Google, đổi/đặt lại mật khẩu) và thao tác quản trị, liên kết, thay đổi quyền, biểu quyết, xóa/khôi phục và thay đổi quan hệ Gia phả.

## 6. Các quyết định chính sách (Đã chốt 2026-12-17)

1. **[P1]** Mỗi Family tối đa 1 `OWNER` và 1 `ADMIN` (có thể kiêm). `ADMIN` được mời/duyệt thành viên và nhường quyền `ADMIN`, không bổ nhiệm thêm `ADMIN` mới.
2. **[P2]** Đại diện mặc định là người tạo Family / người được chỉ định trước; đổi đại diện cần đồng thuận của cả hai bên.
3. **[P3]** `EDITOR` chỉ thêm/sửa, không có quyền xóa (kể cả xóa mềm).
4. **[P4–P6, P10]** Biểu quyết chốt snapshot bất biến khi mở; Family ngắt kết nối: phiếu chưa bỏ không tính, phiếu đã bỏ giữ nguyên và ghi log `DISCONNECTED`; branch vote chỉ đóng sớm khi kết quả không thể đảo ngược (`>50%` hoặc `100%` tổng snapshot); kết quả tự động chốt (`auto-finalize`).
5. **[P7]** Kế nhiệm `OWNER Genealogy`: ngưỡng 90 ngày không hoạt động, nhắc email ngày 75/85/90, sau 90 ngày chuyển cho `ADMIN` lâu năm nhất hoặc mở biểu quyết.
6. **[P8–P9]** Thùng rác lưu 30 ngày (người tạo/`ADMIN`/`OWNER` khôi phục theo đúng phạm vi); Family ↔ Genealogy là quan hệ N–N không giới hạn cứng, có `relationship_label` và duyệt đồng thuận.
