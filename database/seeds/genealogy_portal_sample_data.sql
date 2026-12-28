-- Sample data for Genealogy Portal Modules (Categories, Posts, Library) on Genealogy #2 (Gia phả dòng họ Nguyễn)
set names utf8mb4;

insert ignore into genealogy_categories (id, genealogy_id, name, description, sort_order, created_by, created_at, updated_at) values
(1, 2, 'Phả ký & Nguồn gốc', 'Ghi chép lịch sử hình thành dòng họ, các chi phái và công đức tổ tiên.', 1, 11, '2026-12-01 08:00:00.000', '2026-12-01 08:00:00.000'),
(2, 2, 'Tin tức dòng họ', 'Thông báo họp họ, lễ giỗ tổ, thăm hỏi và tin vui con cháu.', 2, 11, '2026-12-01 08:05:00.000', '2026-12-01 08:05:00.000'),
(3, 2, 'Quỹ khuyến học', 'Vinh danh con cháu đỗ đạt, trao học bổng khuyến học hàng năm.', 3, 12, '2026-12-01 08:10:00.000', '2026-12-01 08:10:00.000'),
(4, 2, 'Nhà thờ tộc & Từ đường', 'Tư liệu tu bổ, kiến trúc và quản lý từ đường dòng họ.', 4, 11, '2026-12-01 08:15:00.000', '2026-12-01 08:15:00.000');

insert ignore into genealogy_posts (id, genealogy_id, category_id, title, summary, content, cover_media_id, status, pinned, created_by, created_at, updated_at) values
(1, 2, 1, 'Lược sử hình thành dòng họ Nguyễn (Chi trưởng Hà Nội)', 'Tổng hợp tư liệu phả ký từ đời cụ Tổ đến các chi phái hiện nay.', 'Dòng họ Nguyễn chi trưởng có cội nguồn lâu đời, luôn đề cao truyền thống hiếu học, đoàn kết và kính trọng tổ tiên.\n\nBan tộc biểu đã số hóa toàn bộ sơ đồ các đời, ghi chép tiểu sử và tư liệu ảnh quý để con cháu các thế hệ dễ dàng tra cứu, gìn giữ gia phong.', 17, 'PUBLISHED', true, 11, '2026-12-05 09:00:00.000', '2026-12-05 09:00:00.000'),
(2, 2, 2, 'Thông báo Lễ Giỗ Tổ & Họp mặt đầu xuân 2027', 'Mời toàn thể các gia đình thành viên về dâng hương tại Từ đường vào sáng mùng 10 tháng Giêng.', 'Kính gửi các gia đình trong dòng họ,\n\nBan đại diện trân trọng kính mời toàn thể con cháu, dâu rể về dự Lễ Giỗ Tổ và họp mặt đầu xuân tại Từ đường dòng họ.\n\nChương trình gồm: Dâng hương tưởng niệm (8:30), Báo cáo tổng kết năm & trao Quỹ khuyến học (10:00), Thụ lộc sum vầy (11:30).', 18, 'PUBLISHED', true, 11, '2026-12-12 10:30:00.000', '2026-12-12 10:30:00.000'),
(3, 2, 3, 'Chúc mừng bé An đạt giải Nhì học sinh giỏi Toán cấp quận', 'Quỹ khuyến học dòng họ trao thưởng động viên thành tích học tập xuất sắc của thế hệ trẻ.', 'Thay mặt Ban khuyến học dòng họ Nguyễn, xin chúc mừng cháu Nguyễn Bình An đã xuất sắc đạt giải Nhì kỳ thi Học sinh giỏi Toán cấp quận năm học 2026–2027.\n\nMong cháu tiếp tục chăm ngoan, học giỏi, phát huy truyền thống hiếu học của dòng họ.', 19, 'PUBLISHED', false, 12, '2026-12-15 14:00:00.000', '2026-12-15 14:00:00.000'),
(4, 2, 4, 'Kế hoạch tu bổ mái ngói & khuôn viên Từ đường (Bản thảo)', 'Dự thảo hạng mục nâng cấp sân vườn và mái ngói trước mùa mưa.', 'Bản thảo dự kiến trình các gia đình đại diện góp ý trước khi mở biểu quyết chính thức trong tháng tới.', null, 'DRAFT', false, 11, '2026-12-18 16:00:00.000', '2026-12-18 16:00:00.000');

insert ignore into genealogy_library_items (id, genealogy_id, media_file_id, title, caption, media_type, taken_date, uploaded_by, created_at, updated_at) values
(1, 2, 17, 'Đại gia đình sum họp dịp lễ Giỗ Tổ', 'Các thế hệ con cháu chụp ảnh lưu niệm cùng ông bà tại sân Từ đường.', 'IMAGE', '2026-02-18', 11, '2026-12-06 09:00:00.000', '2026-12-06 09:00:00.000'),
(2, 2, 18, 'Hoàng hôn chuyến về nguồn Đà Nẵng', 'Kỷ niệm chuyến du lịch kết nối 3 thế hệ trong dòng họ.', 'IMAGE', '2026-07-15', 12, '2026-12-08 11:00:00.000', '2026-12-08 11:00:00.000'),
(3, 2, 19, 'Trao thưởng khuyến học cho thế hệ trẻ', 'Khoảnh khắc ấm áp chúc mừng thành tích học tập của các cháu.', 'IMAGE', '2026-12-12', 12, '2026-12-15 15:00:00.000', '2026-12-15 15:00:00.000'),
(4, 2, 16, 'Hành trình du xuân đầu năm', 'Con cháu các chi nhánh gặp gỡ đầu năm mới.', 'IMAGE', '2026-01-29', 11, '2026-12-16 08:30:00.000', '2026-12-16 08:30:00.000');
