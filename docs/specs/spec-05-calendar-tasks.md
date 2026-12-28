# SPEC-05 — M05 & M06: Family Calendar (Lịch) & Family Tasks (Công Việc)

- **Phân hệ SRS:** M05, M06 (SRS Mục 9, Mục 10, Mục 31)
- **Trạng thái:** Chưa làm
- **Phụ thuộc:** SPEC-03 (Family Management)
- **Ưu tiên:** P1

---

## 1. Mục tiêu & Phạm vi

Hỗ trợ gia đình phối hợp sinh hoạt hằng ngày gọn gàng:
1. **Lịch gia đình (M05):** Tạo, chỉnh sửa, hủy sự kiện chung (sinh nhật, ngày giỗ, lịch khám, họp mặt), mời thành viên trong Family và đặt nhắc nhở.
2. **Công việc gia đình (M06):** Tạo việc cần làm, phân công người thực hiện, theo dõi hạn hoàn thành và cập nhật trạng thái `TODO`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`.

---

## 2. Bảng Database liên quan

- `family_events`
- `event_participants`
- `family_tasks`

---

## 3. Quy tắc nghiệp vụ bắt buộc

- Mọi thời điểm sự kiện và hạn công việc lưu thống nhất **UTC (`datetime(3)`)** trong MySQL và hiển thị theo múi giờ người dùng ở Frontend.
- Người tham gia sự kiện (`participant`) và người được giao việc (`assignee_user_id`) bắt buộc phải là thành viên đang hoạt động (`ACTIVE`) của chính `family_id` đó.
- `VIEWER` trong Family chỉ có quyền xem lịch và danh sách công việc, không được tạo/sửa/xóa.
- Sự kiện và công việc của Family A hoàn toàn tách biệt với Family B.

---

## 4. API Specification

| Method | Endpoint | Quyền tối thiểu | Mô tả |
|---|---|---|---|
| `GET` | `/api/families/{familyId}/events` | Member (`ACTIVE`) | Lấy danh sách sự kiện theo khoảng thời gian (`from`, `to`) |
| `POST` | `/api/families/{familyId}/events` | `OWNER` / `ADMIN` / `MEMBER` | Tạo sự kiện kèm `participantUserIds` và `reminders` |
| `PATCH` | `/api/families/{familyId}/events/{eventId}` | Người tạo / `OWNER` / `ADMIN` | Cập nhật nội dung, thời gian, người tham gia |
| `DELETE` | `/api/families/{familyId}/events/{eventId}` | Người tạo / `OWNER` / `ADMIN` | Xóa mềm / hủy sự kiện |
| `GET` | `/api/families/{familyId}/tasks` | Member (`ACTIVE`) | Danh sách công việc phân trang (lọc `status`, `assigneeId`, `dueBefore`, `q`) |
| `POST` | `/api/families/{familyId}/tasks` | `OWNER` / `ADMIN` / `MEMBER` | Tạo công việc và giao cho thành viên trong Family |
| `PATCH` | `/api/families/{familyId}/tasks/{taskId}` | Người tạo / Người được giao / `OWNER` / `ADMIN` | Cập nhật tiêu đề, hạn, người được giao hoặc trạng thái |
| `DELETE` | `/api/families/{familyId}/tasks/{taskId}` | Người tạo / `OWNER` / `ADMIN` | Xóa mềm công việc |

---

## 5. Frontend & Giao diện

- `/app/calendar`: Chế độ xem Tháng / Tuần / Danh sách sắp tới, modal tạo/sửa sự kiện và chọn thành viên tham gia.
- `/app/tasks`: Danh sách công việc lọc theo trạng thái (`TODO`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`), tìm kiếm nhanh, gán người phụ trách và tick hoàn thành trực tiếp.

---

## 6. Tiêu chí nghiệm thu & Kiểm thử

- [ ] `VIEWER` gọi `POST`/`PATCH`/`DELETE` sự kiện hoặc công việc bị từ chối (`403 Forbidden`).
- [ ] Không cho phép gán `assignee_user_id` là người ngoài Family (`400 Bad Request`).
- [ ] Bộ lọc khoảng thời gian lịch và phân trang công việc hoạt động chính xác.
