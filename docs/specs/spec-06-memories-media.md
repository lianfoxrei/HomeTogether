# SPEC-06 — M07 & M08: Memories (Ký Ức), Albums & Media Bảo Mật

- **Phân hệ SRS:** M07, M08 (SRS Mục 11, Mục 12, Mục 13, Mục 32)
- **Trạng thái:** Chưa làm
- **Phụ thuộc:** SPEC-03 (Family), SPEC-07 (khi chia sẻ phạm vi `GENEALOGY`), Object Storage S3-compatible
- **Ưu tiên:** P1

---

## 1. Mục tiêu & Phạm vi

Lưu giữ câu chuyện, hình ảnh, video và album gia đình với **quyền riêng tư nghiêm ngặt theo từng ký ức**:
1. Tạo, chỉnh sửa, xóa mềm ký ức kèm phạm vi hiển thị `PRIVATE`, `FAMILY`, `GENEALOGY`, `CUSTOM`.
2. Quản lý danh sách người được cấp quyền cho ký ức `CUSTOM` (`memory_custom_shares`).
3. Tạo và quản lý Album (`albums`, `album_items`).
4. Tải lên và phát/tải Media (`media_files`) thông qua **Signed URL ngắn hạn** sau khi xác thực quyền ở Backend.

---

## 2. Bảng Database liên quan

- `memories`
- `memory_custom_viewers`
- `memory_albums`
- `album_media`
- `memory_media`
- `media_files`

---

## 3. Quy tắc nghiệp vụ & Quyền riêng tư bắt buộc (theo `AGENTS.md` mục 3)

- **`PRIVATE`:** Chỉ duy nhất người tạo (`created_by = currentUser.id`) được xem, sửa, xóa. **Kể cả `OWNER` hay `ADMIN` của Family cũng không được xem, sửa hoặc xóa ký ức `PRIVATE` của người khác.**
- **`FAMILY`:** Thành viên `ACTIVE` của Family tương ứng được xem; `ADMIN`/`OWNER` Family **không tự động** có quyền sửa hoặc xóa ký ức của người khác.
- **`GENEALOGY`:** Tuân thủ quyền thành viên và quản trị của Gia phả tương ứng.
- **`CUSTOM`:** Chỉ người tạo và các `user_id` được liệt kê rõ trong `memory_custom_shares` mới được xem.
- **Bảo mật Media:**
  - Tuyệt đối không trả `storage_key` nội bộ hoặc URL công khai vĩnh viễn ra API.
  - Mọi yêu cầu xem/tải ảnh/video phải qua kiểm tra quyền ở Backend trước khi cấp **Signed URL ngắn hạn** (ví dụ 5–15 phút).
- Không xóa cứng ký ức; ưu tiên soft-delete (`deleted_at`).

---

## 4. API Specification

| Method | Endpoint | Auth / Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/api/memories` | Bearer (lọc theo quyền) | Dòng thời gian ký ức phân trang (lọc theo `visibility`, `familyId`, `genealogyId`, `mineOnly`) |
| `POST` | `/api/memories` | Bearer | Tạo ký ức mới (validate phạm vi, `familyId`/`genealogyId`/`customUserIds`) |
| `GET` | `/api/memories/{memoryId}` | Kiểm tra theo `visibility` | Chi tiết ký ức + danh sách media kèm Signed URL ngắn hạn |
| `PATCH` | `/api/memories/{memoryId}` | Chủ sở hữu (`created_by`) | Cập nhật nội dung, phạm vi chia sẻ, danh sách `CUSTOM` |
| `DELETE` | `/api/memories/{memoryId}` | Chủ sở hữu (`created_by`) | Xóa mềm ký ức |
| `GET` / `POST` | `/api/albums` | Bearer | Danh sách & tạo Album |
| `POST` / `DELETE` | `/api/albums/{albumId}/items` | Chủ sở hữu Album | Thêm/gỡ ký ức hoặc media trong Album |
| `POST` | `/api/media/upload-url` | Bearer | Cấp pre-signed upload URL (kiểm tra dung lượng & MIME hợp lệ: image/video) |
| `GET` | `/api/media/{mediaId}/download-url` | Kiểm tra quyền đối tượng cha | Cấp Signed URL ngắn hạn để xem/tải |

---

## 5. Frontend & Giao diện

- `/app/memories`: Dòng thời gian ảnh & câu chuyện, bộ lọc theo phạm vi (*Chỉ mình tôi*, *Gia đình*, *Dòng họ*, *Người tôi chọn*), modal đăng ký ức kèm kéo-thả ảnh/video và chọn quyền riêng tư bằng ngôn ngữ đời thường.
- `/app/albums`: Lưới Album gia đình và trình xem ảnh gọn gàng, tối ưu tải ảnh lazy.

---

## 6. Tiêu chí nghiệm thu & Kiểm thử

- [ ] Test bắt buộc: `OWNER` Family gọi `GET /api/memories/{privateMemoryId}` của thành viên khác bị từ chối (`403` / `404`).
- [ ] Test bắt buộc: `ADMIN` Family gọi `PATCH` / `DELETE` trên ký ức `FAMILY` của thành viên khác bị từ chối (`403`).
- [ ] Test bắt buộc: User không nằm trong `memory_custom_shares` không thể xem ký ức `CUSTOM` hay lấy Signed URL media của ký ức đó (`403`).
- [ ] Response API không bao giờ chứa `storage_key` hoặc URL công khai cố định.
