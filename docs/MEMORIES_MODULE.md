# MEMORIES_MODULE.md
# ĐẶC TẢ CHỨC NĂNG MODULE KÝ ỨC – HOMETOGETHER

**Tên module:** Memories (Ký Ức)  
**Thuộc hệ thống:** HomeTogether – Family  
**Phạm vi:** Quản lý album, ảnh, video và câu chuyện gia đình.  
**Phiên bản:** MVP 1.0

---

# 1. TỔNG QUAN

## 1.1. Mục đích

Module Ký Ức là nơi lưu trữ, quản lý và lưu giữ những khoảnh khắc đáng nhớ của các thành viên trong một Family.

Các thành viên có thể:
- Tạo album ảnh/video.
- Tải ảnh và video lên album.
- Viết và lưu giữ những câu chuyện gia đình.
- Xem lại ký ức theo dòng thời gian.
- Liên kết ký ức với thành viên và sự kiện trong Family.
- Quản lý quyền riêng tư của nội dung.

Mục tiêu không chỉ là lưu trữ ảnh/video mà còn tạo thành một không gian lưu giữ lịch sử và những câu chuyện của gia đình.

## 1.2. Phạm vi hoạt động

**Ký Ức là module độc lập thuộc Family.**

Các nguyên tắc bắt buộc:

1. Ký Ức chỉ hoạt động trong trang quản lý Family.
2. Không thuộc module Gia phả.
3. Không sử dụng dữ liệu hoặc quyền Gia phả để phân quyền Ký Ức.
4. Không tự động chia sẻ Ký Ức với thành viên Gia phả.
5. Mỗi Family quản lý dữ liệu Ký Ức trong phạm vi riêng.
6. Một tài khoản có thể tham gia nhiều Family, nhưng dữ liệu Ký Ức phải được phân tách theo từng Family.
7. Người dùng chỉ được xem nội dung của Family mà họ có quyền truy cập.

## 1.3. Phong cách giao diện

- Phong cách hiện đại, cao cấp, ấm áp và mang tính gia đình.
- Bảng màu natural, ưu tiên màu kem, xanh olive, xanh rêu và màu trung tính.
- Thiết kế ưu tiên hình ảnh, nội dung và trải nghiệm xem lại kỷ niệm.
- Có responsive cho desktop, tablet và mobile.
- Tránh giao diện quá nhiều bảng dữ liệu hoặc các khối thống kê không cần thiết.

---

# 2. CẤU TRÚC CHỨC NĂNG

Menu Ký Ức gồm:

1. Tổng quan.
2. Thư viện ảnh và video.
3. Album.
4. Câu chuyện.
5. Dòng thời gian.
6. Được chia sẻ với tôi.

Các chức năng phải sử dụng chung dữ liệu và thống nhất quyền truy cập.

---

# 3. TRANG TỔNG QUAN KÝ ỨC

## 3.1. Mục đích

Đây là trang mặc định khi thành viên truy cập module Ký Ức trong Family.

## 3.2. Thành phần giao diện

### A. Khu vực giới thiệu

- Tiêu đề Ký Ức.
- Mô tả ngắn.
- Nút Tạo album.
- Nút Viết câu chuyện.

### B. Thống kê

Hiển thị:
- Tổng số album.
- Tổng số ảnh.
- Tổng số video.
- Tổng số câu chuyện.

Chỉ thống kê dữ liệu mà người dùng có quyền truy cập trong Family hiện tại.

### C. Ký ức gần đây

Hiển thị các nội dung mới được tạo hoặc cập nhật:
- Ảnh.
- Video.
- Câu chuyện.

Thông tin:
- Hình ảnh xem trước.
- Tiêu đề.
- Người tạo.
- Ngày tạo hoặc ngày diễn ra.
- Loại nội dung.

Nhấn vào nội dung để mở trang chi tiết.

### D. Album nổi bật

Hiển thị danh sách album:
- Ảnh bìa.
- Tên album.
- Mô tả.
- Số lượng ảnh/video.
- Người tạo.

### E. Dòng thời gian

Hiển thị một số ký ức theo trình tự thời gian.

Có nút Xem tất cả để chuyển sang trang Timeline.

### F. Theo thành viên

Cho phép lọc các ký ức có liên quan đến thành viên trong Family.

### G. Theo sự kiện

Cho phép xem ký ức liên quan đến các sự kiện gia đình.

### H. Được chia sẻ với tôi

Hiển thị những nội dung mà người dùng được phép xem nhưng không phải nội dung do họ tạo.

## 3.3. Thao tác nhanh

- Tạo album.
- Viết câu chuyện.
- Mở thư viện ảnh/video.
- Xem tất cả album.
- Xem dòng thời gian.
- Tìm kiếm ký ức.

---

# 4. QUẢN LÝ ALBUM

## 4.1. Quy tắc nghiệp vụ

Album là đối tượng quản lý nội dung ảnh/video.

**Bắt buộc phải tạo album trước khi thêm ảnh/video vào album.**

Ảnh và video là dữ liệu con thuộc album, có vòng đời phụ thuộc vào album.

## 4.2. Danh sách album

Hiển thị các album mà người dùng có quyền truy cập trong Family hiện tại.

Mỗi album gồm:
- Ảnh bìa.
- Tên album.
- Mô tả.
- Người tạo.
- Ngày tạo.
- Số lượng ảnh.
- Số lượng video.
- Chế độ riêng tư.

### Chức năng

- Xem danh sách.
- Tìm kiếm album.
- Sắp xếp album.
- Tạo album.
- Xem chi tiết.
- Chỉnh sửa.
- Xóa album.

### Bộ lọc

- Album của tôi.
- Album công khai trong gia đình.
- Album riêng tư.
- Theo thời gian tạo.

## 4.3. Tạo album

### Luồng thực hiện

1. Người dùng nhấn Tạo album.
2. Hệ thống mở biểu mẫu.
3. Người dùng nhập thông tin.
4. Người dùng chọn ảnh bìa nếu muốn.
5. Người dùng chọn chế độ riêng tư.
6. Người dùng xác nhận.
7. Backend kiểm tra dữ liệu và quyền.
8. Tạo album.
9. Điều hướng đến trang chi tiết album.

### Dữ liệu album

| Trường | Bắt buộc | Mô tả |
|---|---|---|
| Tên album | Có | Tên album |
| Mô tả | Không | Nội dung giới thiệu |
| Ảnh bìa | Không | Ảnh đại diện album |
| Người tạo | Có | Tài khoản tạo album |
| Family ID | Có | Family sở hữu album |
| Chế độ riêng tư | Có | FAMILY hoặc PRIVATE |
| Ngày tạo | Có | Thời điểm tạo |

### Validation

- Tên album không được để trống.
- Giới hạn độ dài tên và mô tả.
- Kiểm tra định dạng ảnh bìa.
- Kiểm tra dung lượng ảnh.
- Người tạo phải thuộc Family tương ứng và có quyền tạo album.

## 4.4. Chi tiết album

Hiển thị:
- Tên album.
- Mô tả.
- Ảnh bìa.
- Người tạo.
- Ngày tạo.
- Ảnh/video bên trong.
- Tổng số nội dung.
- Chế độ riêng tư.

### Chức năng

- Thêm ảnh/video.
- Xem ảnh/video.
- Chỉnh sửa album.
- Thay đổi ảnh bìa.
- Chỉnh sửa mô tả.
- Xóa ảnh/video khỏi album.
- Xóa album.

## 4.5. Chỉnh sửa album

Cho phép người có quyền:
- Sửa tên.
- Sửa mô tả.
- Thay ảnh bìa.
- Thay đổi chế độ riêng tư nếu có quyền.
- Cập nhật thông tin liên quan.

## 4.6. Xóa album

Khi người dùng nhấn Xóa album:

1. Hiển thị hộp thoại xác nhận.
2. Nêu rõ album và toàn bộ ảnh/video bên trong sẽ bị xóa.
3. Kiểm tra quyền xóa.
4. Thực hiện xóa album.
5. Xóa toàn bộ ảnh/video thuộc album.
6. Xóa hoặc xử lý các dữ liệu liên kết liên quan.
7. Cập nhật giao diện.

**Quy tắc bắt buộc:**

- Xóa album đồng nghĩa xóa toàn bộ ảnh/video thuộc album.
- Không giữ lại ảnh/video như nội dung độc lập sau khi album bị xóa.
- Không để lại bản ghi mồ côi.
- Xóa cả tệp lưu trữ thực tế theo cơ chế an toàn.
- Không xóa những dữ liệu không thuộc album bị xóa.

---

# 5. QUẢN LÝ ẢNH VÀ VIDEO

## 5.1. Quy tắc lưu trữ quan trọng

Một ảnh/video có thể xuất hiện trong nhiều album.

Tuy nhiên, **mỗi album phải sở hữu một bản ảnh/video độc lập**.

Ví dụ:

- Album A chứa ảnh X.
- Album B cũng chứa ảnh X.
- Hệ thống lưu bản X-A cho Album A và bản X-B cho Album B.
- Hai bản có vòng đời độc lập.
- Xóa Album A chỉ xóa X-A.
- X-B trong Album B vẫn tồn tại.

Khi người dùng thêm ảnh từ một album khác vào album hiện tại, hệ thống phải tạo bản sao mới, không sử dụng chung một bản ghi Media.

Không thiết kế quan hệ nhiều-nhiều dùng chung một bản ghi Media gốc giữa các album.

## 5.2. Thư viện ảnh và video

Hiển thị các ảnh/video mà người dùng có quyền xem trong Family.

Có thể trình bày:
- Lưới ảnh.
- Danh sách.
- Nhóm theo ngày/tháng.

Thông tin:
- Ảnh xem trước.
- Tiêu đề.
- Chú thích.
- Ngày chụp.
- Album chứa.
- Người tải lên.
- Loại nội dung.

Bộ lọc:
- Ảnh.
- Video.
- Album.
- Thành viên.
- Sự kiện.
- Thời gian.

## 5.3. Thêm ảnh/video vào album

### Luồng thực hiện

1. Người dùng mở một album.
2. Nhấn Thêm ảnh/video.
3. Chọn một hoặc nhiều tệp.
4. Hệ thống kiểm tra tệp.
5. Người dùng nhập thông tin bổ sung nếu cần.
6. Người dùng xác nhận tải lên.
7. Backend lưu tệp.
8. Backend tạo bản ghi Media độc lập thuộc album.
9. Hiển thị nội dung trong album.

### Validation

- Kiểm tra định dạng.
- Kiểm tra dung lượng.
- Kiểm tra số lượng tệp mỗi lần tải.
- Kiểm tra tính hợp lệ của tệp.
- Xử lý lỗi khi tải lên.
- Không tạo bản ghi trùng do người dùng gửi yêu cầu nhiều lần.

Các định dạng và giới hạn dung lượng cần được cấu hình thống nhất giữa frontend và backend.

## 5.4. Chi tiết ảnh/video

Hiển thị:
- Ảnh hoặc trình phát video.
- Tiêu đề.
- Chú thích.
- Ngày chụp.
- Người tải lên.
- Album chứa.
- Thành viên được gắn.
- Sự kiện liên quan.
- Địa điểm nếu có.

### Thao tác

- Xem toàn màn hình.
- Phóng to/thu nhỏ.
- Phát video.
- Chỉnh sửa tiêu đề.
- Chỉnh sửa chú thích.
- Thay đổi ngày chụp.
- Gắn thành viên.
- Gắn sự kiện.
- Gắn địa điểm.
- Tải xuống nếu được phép.
- Xóa nội dung.

## 5.5. Xóa ảnh/video

Khi xóa ảnh/video:
1. Kiểm tra quyền xóa.
2. Hiển thị xác nhận.
3. Xóa bản ghi Media thuộc album.
4. Xóa tệp lưu trữ tương ứng.
5. Xử lý các liên kết thành viên, sự kiện và địa điểm.
6. Cập nhật số lượng ảnh/video trong album.

Không ảnh hưởng các bản sao cùng nguồn nằm trong album khác.

---

# 6. QUẢN LÝ CÂU CHUYỆN

## 6.1. Mục đích

Cho phép thành viên ghi lại các câu chuyện, kỷ niệm và trải nghiệm của gia đình bằng văn bản.

Câu chuyện có thể chứa:
- Tiêu đề.
- Nội dung.
- Ảnh minh họa.
- Thành viên liên quan.
- Sự kiện liên quan.
- Địa điểm.
- Ngày diễn ra.

## 6.2. Danh sách câu chuyện

Hiển thị:
- Tiêu đề.
- Ảnh bìa hoặc ảnh minh họa.
- Nội dung tóm tắt.
- Người tạo.
- Ngày tạo.
- Ngày cập nhật.
- Chế độ riêng tư.

Chức năng:
- Xem chi tiết.
- Tạo câu chuyện.
- Tìm kiếm.
- Chỉnh sửa.
- Xóa.

## 6.3. Tạo câu chuyện

### Luồng thực hiện

1. Người dùng nhấn Viết câu chuyện.
2. Nhập tiêu đề.
3. Soạn nội dung.
4. Thêm ảnh minh họa nếu cần.
5. Liên kết album nếu cần.
6. Gắn thành viên nếu cần.
7. Gắn sự kiện nếu cần.
8. Gắn địa điểm nếu cần.
9. Chọn chế độ riêng tư.
10. Lưu câu chuyện.
11. Hiển thị trang chi tiết.

### Dữ liệu câu chuyện

| Trường | Bắt buộc | Mô tả |
|---|---|---|
| Tiêu đề | Có | Tiêu đề câu chuyện |
| Nội dung | Có | Nội dung câu chuyện |
| Người tạo | Có | Tài khoản tạo |
| Family ID | Có | Family sở hữu |
| Ảnh minh họa | Không | Ảnh liên quan |
| Ngày diễn ra | Không | Thời điểm sự việc |
| Album liên quan | Không | Album chứa ký ức liên quan |
| Thành viên liên quan | Không | Thành viên trong câu chuyện |
| Sự kiện liên quan | Không | Sự kiện gia đình |
| Địa điểm | Không | Nơi diễn ra |
| Chế độ riêng tư | Có | FAMILY hoặc PRIVATE |
| Ngày tạo | Có | Thời điểm tạo |
| Ngày cập nhật | Có | Thời điểm chỉnh sửa |

## 6.4. Quyền chỉnh sửa câu chuyện

Đối với câu chuyện ở chế độ FAMILY, chỉ ba nhóm đối tượng sau được phép chỉnh sửa:

1. Family OWNER: Người tạo và sở hữu Family Space.
2. Family Head: Chủ gia đình được xác định trong hệ thống Family.
3. Người trực tiếp tạo câu chuyện.

Các thành viên khác chỉ có quyền xem khi câu chuyện ở chế độ FAMILY và họ có quyền truy cập Family.

**Không sử dụng Genealogy OWNER hoặc các vai trò thuộc Gia phả để phân quyền chỉnh sửa câu chuyện.**

Đối với câu chuyện PRIVATE:
- Chỉ người tạo câu chuyện được xem và quản lý.
- Family OWNER và Family Head không mặc nhiên được xem hoặc chỉnh sửa nội dung PRIVATE.
- Không được để quyền quản trị Family vượt qua chế độ riêng tư này.

## 6.5. Quyền xóa câu chuyện

Quyền xóa phải được kiểm tra riêng, không tự động suy ra từ quyền chỉnh sửa.

Quy tắc:
- Người tạo câu chuyện có thể xóa câu chuyện của mình.
- Family OWNER và Family Head có thể thực hiện quyền quản lý/xóa đối với câu chuyện FAMILY theo chính sách Family.
- Thành viên khác không được xóa câu chuyện của người khác.
- Nội dung PRIVATE chỉ người tạo được quản lý và xóa.

## 6.6. Chỉnh sửa câu chuyện

Cho phép:
- Đổi tiêu đề.
- Chỉnh sửa nội dung.
- Thêm hoặc thay ảnh minh họa.
- Cập nhật thành viên liên quan.
- Cập nhật sự kiện.
- Cập nhật địa điểm.
- Cập nhật ngày diễn ra.

Không cho phép người không có quyền thay đổi chủ sở hữu hoặc tác giả ban đầu.

## 6.7. Xóa câu chuyện

1. Kiểm tra quyền.
2. Hiển thị xác nhận.
3. Xóa câu chuyện.
4. Xử lý các liên kết liên quan.
5. Không xóa ảnh/video gốc thuộc album chỉ vì câu chuyện đang tham chiếu chúng.

---

# 7. DÒNG THỜI GIAN KÝ ỨC

## 7.1. Mục đích

Tổng hợp ký ức tự động theo thời gian để thành viên có thể xem lại những sự kiện và khoảnh khắc trong quá khứ.

Dữ liệu:
- Ảnh.
- Video.
- Câu chuyện.

## 7.2. Giao diện

- Nhóm theo năm.
- Mở rộng theo tháng.
- Hiển thị ảnh/video/câu chuyện.
- Hiển thị tiêu đề.
- Hiển thị ngày diễn ra.
- Nhấn vào nội dung để xem chi tiết.

## 7.3. Bộ lọc

- Năm.
- Tháng.
- Khoảng thời gian.
- Thành viên.
- Album.
- Sự kiện.
- Loại nội dung.

## 7.4. Quy tắc

- Timeline được tạo tự động.
- Không yêu cầu người dùng tạo mốc thời gian thủ công.
- Ưu tiên ngày diễn ra sự việc hoặc ngày chụp.
- Nếu không có ngày diễn ra, sử dụng ngày tạo làm phương án thay thế.
- Chỉ hiển thị nội dung người dùng có quyền xem.
- Không hiển thị nội dung PRIVATE của người khác.
- Không tổng hợp dữ liệu từ Family khác.

---

# 8. LIÊN KẾT THÀNH VIÊN, SỰ KIỆN VÀ ĐỊA ĐIỂM

## 8.1. Gắn thành viên

Cho phép liên kết ảnh, video hoặc câu chuyện với một hoặc nhiều thành viên thuộc Family hiện tại.

Ví dụ:
- Ảnh sinh nhật mẹ.
- Ảnh tốt nghiệp của anh trai.
- Câu chuyện về chuyến du lịch gia đình.

### Luồng

1. Mở thông tin ký ức.
2. Chọn Gắn thành viên.
3. Hiển thị danh sách thành viên thuộc Family.
4. Chọn một hoặc nhiều người.
5. Lưu liên kết.

### Quy tắc

- Chỉ sử dụng thành viên trong Family hiện tại.
- Không sử dụng Person ID từ Gia phả.
- Việc gắn thành viên không tự động cấp quyền truy cập PRIVATE.
- Thành viên được gắn không mặc nhiên có quyền chỉnh sửa nội dung.

## 8.2. Liên kết sự kiện

Cho phép liên kết ký ức với các sự kiện đã tồn tại trong module Sự kiện của Family.

Ví dụ:
- Sinh nhật.
- Đám cưới.
- Du lịch.
- Lễ tốt nghiệp.
- Kỷ niệm gia đình.

### Luồng

1. Chọn Liên kết sự kiện.
2. Hiển thị danh sách sự kiện trong Family hiện tại.
3. Chọn sự kiện.
4. Lưu liên kết.

Không tự động tạo sự kiện mới khi người dùng chỉ đang gắn sự kiện vào ký ức.

## 8.3. Địa điểm

Cho phép lưu:
- Tên địa điểm.
- Địa chỉ.
- Tọa độ nếu có.
- Ngày diễn ra.

Địa điểm không bắt buộc.

Có thể hỗ trợ đọc EXIF để đề xuất ngày chụp và vị trí nếu có dữ liệu hợp lệ. Không tự động công khai thông tin vị trí riêng tư.

---

# 9. TÌM KIẾM VÀ LỌC

## 9.1. Tìm kiếm

Cho phép tìm kiếm:
- Tên album.
- Tiêu đề ảnh/video.
- Chú thích ảnh/video.
- Tiêu đề câu chuyện.
- Nội dung câu chuyện.

## 9.2. Bộ lọc

- Album.
- Loại nội dung.
- Thành viên.
- Sự kiện.
- Thời gian.
- Chế độ riêng tư.

## 9.3. Quy tắc

- Chỉ tìm kiếm nội dung trong Family hiện tại mà người dùng có quyền truy cập.
- Không trả về nội dung PRIVATE của người khác.
- Có phân trang hoặc tải thêm khi dữ liệu lớn.
- Không tải toàn bộ ảnh/video về frontend cùng lúc.
- Ưu tiên thumbnail để tối ưu hiệu năng.
- Có trạng thái rỗng khi không có kết quả.

---

# 10. ĐƯỢC CHIA SẺ VỚI TÔI

## 10.1. Mục đích

Hiển thị các nội dung thuộc Family mà người dùng có quyền xem nhưng không phải do chính họ tạo.

Đây là khu vực hỗ trợ tìm lại nội dung gia đình, không phải hệ thống cấp quyền chia sẻ riêng cho từng cá nhân.

## 10.2. Danh sách

Hiển thị:
- Tên nội dung.
- Ảnh xem trước.
- Người tạo.
- Thời gian tạo.
- Loại nội dung.
- Album liên quan nếu có.

## 10.3. Quy tắc

- Nội dung FAMILY được hiển thị theo quyền thành viên Family.
- Nội dung PRIVATE của người khác không được xuất hiện.
- Không tạo cơ chế chia sẻ riêng theo từng người.
- Backend phải kiểm tra quyền trước khi trả dữ liệu.

---

# 11. QUYỀN RIÊNG TƯ

## 11.1. Chỉ có hai chế độ

Module chỉ sử dụng hai chế độ riêng tư:

### FAMILY

Tên hiển thị: Công khai trong gia đình.

Giá trị đề xuất: `FAMILY`

Quy tắc:
- Thành viên có quyền truy cập Family tương ứng được xem.
- Không giới hạn người xem theo từng cá nhân.
- Nội dung chỉ nằm trong Family sở hữu.
- Người thuộc Family khác không tự động được xem.
- Thành viên Gia phả không tự động được xem.
- Family OWNER và Family Head không cần được cấp quyền xem riêng đối với nội dung FAMILY.

### PRIVATE

Tên hiển thị: Chỉ mình tôi.

Giá trị đề xuất: `PRIVATE`

Quy tắc:
- Chỉ người tạo nội dung được xem.
- Không công khai cho các thành viên khác.
- Family OWNER không mặc nhiên có quyền xem.
- Family Head không mặc nhiên có quyền xem.
- Không chia sẻ riêng cho từng người.
- Không hiển thị trong danh sách, Timeline hoặc kết quả tìm kiếm của người khác.

## 11.2. Áp dụng cho các đối tượng

Hai chế độ trên phải áp dụng thống nhất cho:
- Album.
- Ảnh.
- Video.
- Câu chuyện.

## 11.3. Quy tắc kế thừa

- Ảnh/video thuộc album và tuân theo phạm vi riêng tư của album.
- Nội dung không được vượt qua quyền riêng tư của album sở hữu.
- Câu chuyện có thể có chế độ riêng tư độc lập.
- Backend phải kiểm tra cả Family ID và quyền riêng tư.
- Không được chỉ ẩn nội dung ở frontend.

---

# 12. QUẢN LÝ TÀI KHOẢN BỊ XÓA

Đây là quy tắc nghiệp vụ đặc biệt, cần được triển khai thống nhất với cơ chế xóa tài khoản của HomeTogether.

## 12.1. Khi người dùng xóa tài khoản

Phải phân biệt dữ liệu FAMILY và PRIVATE.

### Dữ liệu FAMILY

- Giữ lại nội dung công khai trong gia đình.
- Không xóa album FAMILY chỉ vì người tạo tài khoản bị xóa.
- Không xóa ảnh/video FAMILY.
- Không xóa câu chuyện FAMILY.
- Giữ lại nội dung để các thành viên khác tiếp tục xem.
- Xử lý thông tin tác giả theo cơ chế tài khoản đã xóa.
- Không để dữ liệu bị lỗi khóa ngoại khi xóa tài khoản.

### Dữ liệu PRIVATE

- Xóa các nội dung PRIVATE do tài khoản đó sở hữu.
- Xóa album PRIVATE và ảnh/video thuộc album.
- Xóa câu chuyện PRIVATE.
- Xóa các tệp lưu trữ tương ứng.
- Xử lý các liên kết phụ thuộc.

## 12.2. Quy tắc quan trọng

- Chỉ dữ liệu PRIVATE thuộc tài khoản bị xóa mới bị xóa theo chính sách này.
- Dữ liệu FAMILY vẫn được giữ nguyên.
- Không chuyển nội dung PRIVATE thành FAMILY.
- Không chuyển nội dung FAMILY thành PRIVATE.
- Không xóa nội dung công khai chỉ vì tài khoản tác giả không còn tồn tại.
- Phải bảo toàn tính toàn vẹn dữ liệu.

---

# 13. BÌNH LUẬN VÀ LƯỢT THÍCH

Đây là chức năng định hướng phát triển tương lai.

Có thể bao gồm:
- Bình luận.
- Trả lời bình luận.
- Thích nội dung.
- Thống kê tương tác.

**Không triển khai trong MVP.**

Không tạo API, database hoặc giao diện dành riêng cho bình luận và lượt thích ở giai đoạn MVP.

Khi phát triển sau này, phải tuân theo quyền riêng tư FAMILY/PRIVATE hiện có.

---

# 14. TRẠNG THÁI GIAO DIỆN

Frontend cần xử lý đầy đủ:

| Trạng thái | Mô tả |
|---|---|
| Loading | Đang tải dữ liệu |
| Empty | Chưa có dữ liệu |
| Error | Tải dữ liệu thất bại |
| Unauthorized | Không có quyền truy cập |
| Uploading | Đang tải tệp |
| Upload failed | Tải tệp thất bại |
| Success | Thao tác thành công |
| Confirm delete | Xác nhận trước khi xóa |

Khi chưa có dữ liệu:
- Hiển thị hướng dẫn tạo album đầu tiên.
- Có nút tạo album.
- Có hướng dẫn thêm ảnh/video.
- Không để trang trống.

---

# 15. QUY TẮC NGHIỆP VỤ TỔNG HỢP

| Mã | Quy tắc |
|---|---|
| MEM-BR-01 | Phải tạo album trước khi thêm ảnh/video. |
| MEM-BR-02 | Một ảnh/video có thể xuất hiện trong nhiều album dưới dạng các bản độc lập. |
| MEM-BR-03 | Mỗi album sở hữu bản ghi và tệp ảnh/video riêng. |
| MEM-BR-04 | Xóa album phải xóa toàn bộ ảnh/video thuộc album đó. |
| MEM-BR-05 | Xóa một album không ảnh hưởng bản sao trong album khác. |
| MEM-BR-06 | Chỉ có hai chế độ riêng tư FAMILY và PRIVATE. |
| MEM-BR-07 | FAMILY cho phép thành viên có quyền trong Family xem nội dung. |
| MEM-BR-08 | PRIVATE chỉ người tạo được xem và quản lý. |
| MEM-BR-09 | Không có chia sẻ riêng theo từng người. |
| MEM-BR-10 | Ký Ức chỉ thuộc module Family. |
| MEM-BR-11 | Không liên kết phân quyền với Gia phả. |
| MEM-BR-12 | Gắn thành viên không đồng nghĩa cấp quyền truy cập PRIVATE. |
| MEM-BR-13 | Câu chuyện FAMILY được chỉnh sửa bởi Family OWNER, Family Head hoặc người tạo. |
| MEM-BR-14 | Câu chuyện PRIVATE chỉ người tạo được xem và quản lý. |
| MEM-BR-15 | Quyền xóa phải được kiểm tra riêng. |
| MEM-BR-16 | Timeline chỉ tổng hợp nội dung người dùng có quyền xem. |
| MEM-BR-17 | Khi thành viên rời Family, thu hồi quyền xem nội dung FAMILY của Family đó. |
| MEM-BR-18 | Không xóa nội dung FAMILY chỉ vì thành viên rời Family. |
| MEM-BR-19 | Khi xóa tài khoản, giữ dữ liệu FAMILY và xóa dữ liệu PRIVATE thuộc tài khoản. |
| MEM-BR-20 | Không chuyển đổi quyền riêng tư tự động khi tài khoản bị xóa. |
| MEM-BR-21 | Mọi API đều phải kiểm tra quyền tại backend. |
| MEM-BR-22 | Không để nội dung PRIVATE xuất hiện trong tìm kiếm của người khác. |

---

# 16. PHẠM VI MVP

## 16.1. Chức năng bắt buộc

- [ ] Trang tổng quan Ký Ức.
- [ ] Danh sách album.
- [ ] Tạo album.
- [ ] Chỉnh sửa album.
- [ ] Xóa album và toàn bộ media bên trong.
- [ ] Xem chi tiết album.
- [ ] Thêm ảnh/video.
- [ ] Tạo bản media độc lập cho từng album.
- [ ] Xem ảnh/video.
- [ ] Chỉnh sửa thông tin ảnh/video.
- [ ] Xóa ảnh/video.
- [ ] Tạo câu chuyện.
- [ ] Xem câu chuyện.
- [ ] Chỉnh sửa câu chuyện.
- [ ] Xóa câu chuyện.
- [ ] Dòng thời gian tự động.
- [ ] Gắn thành viên Family.
- [ ] Gắn sự kiện Family.
- [ ] Gắn địa điểm.
- [ ] Tìm kiếm và lọc.
- [ ] Chế độ FAMILY.
- [ ] Chế độ PRIVATE.
- [ ] Phân quyền Family OWNER.
- [ ] Phân quyền Family Head.
- [ ] Phân quyền người tạo câu chuyện.
- [ ] Xử lý tài khoản bị xóa.
- [ ] Kiểm tra quyền backend.

## 16.2. Chưa triển khai

- [ ] Bình luận.
- [ ] Trả lời bình luận.
- [ ] Lượt thích.
- [ ] Nhận diện khuôn mặt bằng AI.
- [ ] Tìm kiếm bằng ngôn ngữ tự nhiên.
- [ ] Phục hồi ảnh cũ bằng AI.
- [ ] Tạo video kỷ niệm tự động.
- [ ] Voice Memories.
- [ ] Time Capsule.
- [ ] Digital Legacy.

Không tự ý triển khai các chức năng trên trong MVP.

---

# 17. YÊU CẦU KỸ THUẬT

## 17.1. Frontend

- Tái sử dụng component.
- Phân tách trang danh sách, trang chi tiết và biểu mẫu.
- Có validation dữ liệu.
- Có thông báo lỗi rõ ràng.
- Có phân trang hoặc infinite scroll.
- Lazy loading ảnh.
- Sử dụng thumbnail khi hiển thị danh sách.
- Có responsive.
- Tối ưu trải nghiệm xem ảnh/video.
- Không tải toàn bộ dữ liệu cùng lúc.

## 17.2. Backend

- Tách nghiệp vụ Album, Media, Story và Timeline.
- Kiểm tra quyền truy cập tại backend.
- Kiểm tra Family ID ở tất cả API liên quan.
- Không tin tưởng ID hoặc quyền do frontend gửi lên.
- Kiểm tra quyền sở hữu và vai trò Family.
- Kiểm soát định dạng, dung lượng tệp.
- Hỗ trợ phân trang và lọc.
- Có cơ chế xử lý xóa an toàn.
- Xử lý dữ liệu tác giả khi xóa tài khoản.
- Bảo đảm không còn bản ghi mồ côi.

## 17.3. Database

Thiết kế database phải bảo đảm:

- Album thuộc một Family.
- Media thuộc một Album.
- Một album có nhiều Media.
- Media không được dùng chung bản ghi giữa các album.
- Story thuộc một Family.
- Media và Story có chế độ riêng tư.
- Liên kết thành viên và sự kiện phải thuộc đúng Family.
- Khi xóa Album, Media và tệp thuộc album phải được xử lý theo chính sách xóa.
- Khi xóa tài khoản, dữ liệu FAMILY vẫn được bảo toàn.
- Dữ liệu PRIVATE thuộc tài khoản bị xóa phải được xóa.
- Không phụ thuộc bảng hoặc quyền của Gia phả.

Cần thiết kế khóa ngoại và cơ chế xóa phù hợp, nhưng không sử dụng cascade xóa tài khoản một cách máy móc vì có thể làm mất dữ liệu FAMILY cần giữ lại.

---

# 18. YÊU CẦU DÀNH CHO AI KHI TRIỂN KHAI

Trước khi viết code, phải thực hiện:

1. Đọc toàn bộ cấu trúc codebase hiện tại.
2. Đọc SRS, BUSINESS_RULES, PERMISSION_MATRIX và ERD.
3. Kiểm tra module Family hiện có.
4. Kiểm tra cơ chế xác thực và phân quyền.
5. Kiểm tra cấu trúc thành viên Family.
6. Kiểm tra cách hệ thống xác định Family OWNER và Family Head.
7. Kiểm tra module Sự kiện.
8. Đề xuất cấu trúc database và API.
9. Đối chiếu với quy tắc nghiệp vụ trong tài liệu này.
10. Báo cáo những điểm mâu thuẫn trước khi thay đổi code.

## Nguyên tắc triển khai

- Không tự ý thay đổi kiến trúc tổng thể.
- Không tạo dữ liệu trùng lặp.
- Không tạo chức năng liên quan đến Gia phả trong module Ký Ức.
- Không tự ý bổ sung chế độ riêng tư thứ ba.
- Không tự ý thêm quyền chia sẻ riêng theo từng người.
- Không tự ý thêm bình luận hoặc lượt thích vào MVP.
- Không thay đổi các quy tắc đã xác nhận.
- Không phá vỡ chức năng đang hoạt động.
- Phải có validation và xử lý lỗi.
- Phải kiểm tra bảo mật ở backend.

## Thứ tự triển khai

**Giai đoạn 1:**
- Database.
- Quyền riêng tư.
- Phân quyền Family.
- Xử lý xóa tài khoản.

**Giai đoạn 2:**
- Quản lý album.
- Upload ảnh/video.
- Xem và quản lý media.
- Xóa album và media.

**Giai đoạn 3:**
- Quản lý câu chuyện.
- Phân quyền chỉnh sửa và xóa câu chuyện.

**Giai đoạn 4:**
- Timeline.
- Liên kết thành viên.
- Liên kết sự kiện.
- Địa điểm.

**Giai đoạn 5:**
- Tìm kiếm.
- Lọc.
- Tối ưu hiệu năng.
- Kiểm thử bảo mật.

## Tiêu chí hoàn thành

Module Ký Ức được xem là hoàn thành MVP khi:

1. Thành viên có thể tạo và quản lý album.
2. Thành viên có thể tải ảnh/video lên album.
3. Mỗi album quản lý bản media độc lập.
4. Xóa album sẽ xóa toàn bộ media thuộc album.
5. Thành viên có thể tạo và quản lý câu chuyện theo đúng quyền.
6. Timeline hiển thị đúng nội dung.
7. Có thể gắn thành viên và sự kiện trong Family.
8. Hai chế độ FAMILY và PRIVATE hoạt động chính xác.
9. Không xảy ra truy cập chéo giữa các Family.
10. Không có truy cập trái phép vào PRIVATE.
11. Xóa tài khoản không làm mất dữ liệu FAMILY.
12. Dữ liệu PRIVATE được xử lý xóa đúng chính sách.
13. Không phụ thuộc Gia phả.
14. Giao diện hoạt động tốt trên desktop và mobile.