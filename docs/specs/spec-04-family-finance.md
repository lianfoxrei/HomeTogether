# SPEC-04 — M04: Family Finance (Thu Chi, Ngân Sách & Mục Tiêu Tiết Kiệm)

- **Phân hệ SRS:** M04 (SRS Mục 8, Mục 30)
- **Trạng thái:** Chưa làm
- **Phụ thuộc:** SPEC-03 (Family Management)
- **Ưu tiên:** P1

---

## 1. Mục tiêu & Phạm vi

Xây dựng hệ thống quản lý tài chính gia đình minh bạch, chính xác tuyệt đối về số liệu:
1. Quản lý danh mục `INCOME` / `EXPENSE` (danh mục hệ thống + danh mục tùy chỉnh của từng Family).
2. Ghi nhận, sửa, hủy và xóa mềm giao dịch thu chi kèm danh sách người đóng góp (`contributors`).
3. Tổng hợp báo cáo thu chi theo tháng/kỳ và theo danh mục.
4. Lập ngân sách theo danh mục (`finance_budgets`) và cảnh báo khi gần/vượt mức.
5. Quản lý mục tiêu tiết kiệm chung (`savings_goals`) và lịch sử đóng góp vào mục tiêu (`savings_goal_contributions`).

---

## 2. Bảng Database liên quan

- `finance_categories`
- `finance_transactions`
- `transaction_contributors`
- `family_budgets`
- `savings_goals`

---

## 3. Quy tắc nghiệp vụ bắt buộc (theo `AGENTS.md` mục 5 & SRS Mục 8)

- **Tiền tệ dùng `BigDecimal` / `decimal(15,2)`**, tuyệt đối không dùng `float` hoặc `double`.
- Mỗi giao dịch chỉ thuộc đúng một loại: `INCOME` hoặc `EXPENSE`.
- **Không cộng trùng đóng góp:** `finance_transaction_contributors` chỉ mô tả cách giao dịch được thanh toán/đóng góp; số tiền của từng contributor **không bao giờ** được cộng thêm thành thu nhập hay chi tiêu mới.
- **Tách biệt mục tiêu tiết kiệm:** Đóng góp vào `savings_goals` **không tự động sinh** một giao dịch `finance_transactions`.
- **Loại trừ giao dịch không hiệu lực:** Mọi tính toán tổng thu, tổng chi và mức tiêu ngân sách phải **loại trừ** giao dịch có trạng thái `CANCELLED` hoặc đã xóa mềm (`deleted_at IS NOT NULL`).
- **Kiểm tra danh mục:** `category_id` của giao dịch phải thuộc chính `family_id` đó hoặc là danh mục hệ thống hợp lệ (`is_system = true`) và khớp loại `INCOME`/`EXPENSE`.
- **Không xóa cứng** giao dịch tài chính; dùng soft-delete (`deleted_at`).

---

## 4. API Specification

| Method | Endpoint | Quyền tối thiểu | Mô tả |
|---|---|---|---|
| `GET` | `/api/families/{familyId}/finance/categories` | Member | Danh sách danh mục hệ thống + danh mục của Family |
| `POST` | `/api/families/{familyId}/finance/categories` | `OWNER` / `ADMIN` | Tạo danh mục thu/chi tùy chỉnh cho Family |
| `GET` | `/api/families/{familyId}/finance/transactions` | Member | Danh sách giao dịch phân trang (lọc theo `type`, `categoryId`, `from`, `to`, `status`) |
| `POST` | `/api/families/{familyId}/finance/transactions` | `OWNER` / `ADMIN` / `MEMBER` | Tạo giao dịch mới kèm danh sách `contributors` (atomic transaction) |
| `PATCH` | `/api/families/{familyId}/finance/transactions/{id}` | Người tạo / `OWNER` / `ADMIN` | Cập nhật giao dịch hoặc chuyển trạng thái `CANCELLED` |
| `DELETE` | `/api/families/{familyId}/finance/transactions/{id}` | Người tạo / `OWNER` / `ADMIN` | Xóa mềm (`deleted_at`) |
| `GET` | `/api/families/{familyId}/finance/summary` | Member | Tổng thu, tổng chi, số dư ròng và tỷ trọng theo danh mục theo tháng/năm |
| `GET` / `POST` | `/api/families/{familyId}/finance/budgets` | Member / `OWNER,ADMIN` | Xem & thiết lập hạn mức ngân sách theo tháng và danh mục |
| `GET` / `POST` | `/api/families/{familyId}/finance/savings-goals` | Member (xem) / `OWNER,ADMIN` (quản lý) | Xem & tạo mục tiêu tiết kiệm chung |
| `POST` | `/api/families/{familyId}/finance/savings-goals/{goalId}/contributions` | Member | Ghi nhận đóng góp tiến độ cho mục tiêu tiết kiệm |

---

## 5. Frontend & Giao diện

- `/app/finance`:
  - Thẻ tổng quan Thu nhập / Chi tiêu / Còn lại định dạng `tabular-nums` theo locale (`vi`, `en`, `ja`, `zh-CN`).
  - Biểu đồ thu chi theo thời gian và tỷ trọng theo danh mục (tương thích cả Light & Dark Mode).
  - Bảng giao dịch có bộ lọc ngày/danh mục/loại và phân trang.
  - Tab Ngân sách (thanh tiến độ theo danh mục) và Tab Mục tiêu tiết kiệm chung.

---

## 6. Tiêu chí nghiệm thu & Kiểm thử

- [ ] Giao dịch `CANCELLED` và soft-deleted bị loại trừ hoàn toàn khỏi `summary` và mức sử dụng `budgets`.
- [ ] Giao dịch có 2 contributors (ví dụ 600k + 400k cho hóa đơn 1.000k) chỉ tính đúng `1.000k` vào tổng chi.
- [ ] Đóng góp vào `savings_goals` không tạo thêm bản ghi trong `finance_transactions`.
- [ ] Không cho phép dùng `category_id` của Family khác (`400` / `403`).
