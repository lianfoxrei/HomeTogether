-- memories_sample_data.sql
-- Sample data for Memories Module MVP 1.0 (Family 5: Minh/Lan/An & Family 1: Luyen)
-- Uses local WebP files placed in backend/storage/media/seed/

-- Clean previous sample rows for idempotent re-run (only titles matching this seed)
delete am from album_media am
join memory_albums ma on ma.id = am.album_id
where ma.title in (
    'Chuyến du lịch Đà Nẵng 2026',
    'Sinh nhật & Kỷ niệm gia đình',
    'Tết Sum Vầy 2026',
    'Nhật ký ảnh riêng của Minh',
    'Khoảnh khắc sum vầy cuối tuần',
    'Chuyến đi đáng nhớ'
);

delete from memories
where title in (
    'Chiều hoàng hôn bên bãi biển Mỹ Khê',
    'Bữa tiệc sinh nhật bất ngờ cho bé An',
    'Kỷ niệm 12 năm ngày cưới của bố mẹ',
    'Đêm giao thừa quây quần gói bánh chưng',
    'Ghi chú riêng kế hoạch bất ngờ cho cả nhà',
    'Bữa cơm ấm cúng ngày cuối tuần',
    'Kế hoạch du lịch mùa hè của cả nhà'
);

update memories m
join memory_albums ma on ma.id = m.album_id
set m.album_id = null
where ma.title in (
    'Chuyến du lịch Đà Nẵng 2026',
    'Sinh nhật & Kỷ niệm gia đình',
    'Tết Sum Vầy 2026',
    'Nhật ký ảnh riêng của Minh',
    'Khoảnh khắc sum vầy cuối tuần',
    'Chuyến đi đáng nhớ'
);

delete from memory_albums
where title in (
    'Chuyến du lịch Đà Nẵng 2026',
    'Sinh nhật & Kỷ niệm gia đình',
    'Tết Sum Vầy 2026',
    'Nhật ký ảnh riêng của Minh',
    'Khoảnh khắc sum vầy cuối tuần',
    'Chuyến đi đáng nhớ'
);

delete from media_files where storage_key like 'seed/f%';

-- ==================== FAMILY 5 (Minh=11, Lan=12, An=13) ====================

-- Media files for Family 5 (each album media owns an independent file per MEM-BR-03)
insert into media_files (uploaded_by, storage_provider, storage_key, original_name, mime_type, file_size, media_type) values
(11, 'LOCAL_S3_COMPAT', 'seed/f5-1.webp', 'danang-beach.webp', 'image/webp', 124500, 'IMAGE');
set @mf_f5_1 = last_insert_id();

insert into media_files (uploaded_by, storage_provider, storage_key, original_name, mime_type, file_size, media_type) values
(12, 'LOCAL_S3_COMPAT', 'seed/f5-2.webp', 'danang-dinner.webp', 'image/webp', 142300, 'IMAGE');
set @mf_f5_2 = last_insert_id();

insert into media_files (uploaded_by, storage_provider, storage_key, original_name, mime_type, file_size, media_type) values
(13, 'LOCAL_S3_COMPAT', 'seed/f5-3.webp', 'danang-sunset.webp', 'image/webp', 118900, 'IMAGE');
set @mf_f5_3 = last_insert_id();

insert into media_files (uploaded_by, storage_provider, storage_key, original_name, mime_type, file_size, media_type) values
(12, 'LOCAL_S3_COMPAT', 'seed/f5-4.webp', 'birthday-an.webp', 'image/webp', 135000, 'IMAGE');
set @mf_f5_4 = last_insert_id();

insert into media_files (uploaded_by, storage_provider, storage_key, original_name, mime_type, file_size, media_type) values
(12, 'LOCAL_S3_COMPAT', 'seed/f5-5.webp', 'anniversary-12y.webp', 'image/webp', 129400, 'IMAGE');
set @mf_f5_5 = last_insert_id();

insert into media_files (uploaded_by, storage_provider, storage_key, original_name, mime_type, file_size, media_type) values
(13, 'LOCAL_S3_COMPAT', 'seed/f5-6.webp', 'tet-sum-vay.webp', 'image/webp', 151200, 'IMAGE');
set @mf_f5_6 = last_insert_id();

insert into media_files (uploaded_by, storage_provider, storage_key, original_name, mime_type, file_size, media_type) values
(11, 'LOCAL_S3_COMPAT', 'seed/f5-7.webp', 'tet-banh-chung.webp', 'image/webp', 142300, 'IMAGE');
set @mf_f5_7 = last_insert_id();

insert into media_files (uploaded_by, storage_provider, storage_key, original_name, mime_type, file_size, media_type) values
(11, 'LOCAL_S3_COMPAT', 'seed/f5-8.webp', 'minh-private-note.webp', 'image/webp', 124500, 'IMAGE');
set @mf_f5_8 = last_insert_id();

-- Albums for Family 5
insert into memory_albums (family_id, created_by, title, description, cover_media_id, visibility, status) values
(5, 11, 'Chuyến du lịch Đà Nẵng 2026', 'Kỳ nghỉ hè 4 ngày 3 đêm của cả nhà tại biển Mỹ Khê và Hội An.', @mf_f5_1, 'FAMILY', 'ACTIVE');
set @alb_f5_travel = last_insert_id();

insert into memory_albums (family_id, created_by, title, description, cover_media_id, visibility, status) values
(5, 12, 'Sinh nhật & Kỷ niệm gia đình', 'Lưu giữ những ngày sinh nhật và kỷ niệm ngày cưới ấm áp.', @mf_f5_4, 'FAMILY', 'ACTIVE');
set @alb_f5_bday = last_insert_id();

insert into memory_albums (family_id, created_by, title, description, cover_media_id, visibility, status) values
(5, 13, 'Tết Sum Vầy 2026', 'Khoảnh khắc đón giao thừa, gói bánh chưng và chúc Tết ông bà.', @mf_f5_6, 'FAMILY', 'ACTIVE');
set @alb_f5_tet = last_insert_id();

insert into memory_albums (family_id, created_by, title, description, cover_media_id, visibility, status) values
(5, 11, 'Nhật ký ảnh riêng của Minh', 'Album cá nhân chỉ mình Minh xem được để lưu các bức ảnh yêu thích.', @mf_f5_8, 'PRIVATE', 'ACTIVE');
set @alb_f5_priv = last_insert_id();

-- Independent album_media rows for Family 5
insert into album_media (album_id, family_id, media_id, uploaded_by, title, caption, taken_date, location_name, event_id, tagged_user_ids_json) values
(@alb_f5_travel, 5, @mf_f5_1, 11, 'Bình minh biển Mỹ Khê', 'Cả nhà dậy sớm đi dạo dọc bờ biển Đà Nẵng.', '2026-08-12', 'Biển Mỹ Khê, Đà Nẵng', null, '11,12,13'),
(@alb_f5_travel, 5, @mf_f5_2, 12, 'Bữa tối hải sản bên bờ biển', 'Cả gia đình quây quần thưởng thức hải sản tươi ngon.', '2026-08-13', 'Sơn Trà, Đà Nẵng', null, '11,12,13'),
(@alb_f5_travel, 5, @mf_f5_3, 13, 'Phố cổ Hội An về đêm', 'Đèn lồng rực rỡ bên sông Hoài cùng bố mẹ.', '2026-08-14', 'Hội An, Quảng Nam', null, '11,12,13'),
(@alb_f5_bday, 5, @mf_f5_4, 12, 'Thổi nến sinh nhật bé An', 'Bé An ước một điều ước thật to trước bánh kem.', '2026-11-20', 'Nhà riêng, Hà Nội', 6, '11,12,13'),
(@alb_f5_bday, 5, @mf_f5_5, 12, 'Kỷ niệm 12 năm ngày cưới', 'Bữa tối ấm áp kỷ niệm 12 năm chung sống của bố mẹ.', '2026-10-15', 'Hồ Tây, Hà Nội', 8, '11,12'),
(@alb_f5_tet, 5, @mf_f5_6, 13, 'Cả nhà chụp ảnh sáng mùng 1 Tết', 'Ai cũng rạng rỡ trong trang phục áo dài truyền thống.', '2026-02-17', 'Nam Định', 9, '11,12,13'),
(@alb_f5_tet, 5, @mf_f5_7, 11, 'Nồi bánh chưng đêm 30 Tết', 'Cả nhà thức trông nồi bánh chưng và kể chuyện năm cũ.', '2026-02-16', 'Nam Định', 9, '11,12,13'),
(@alb_f5_priv, 5, @mf_f5_8, 11, 'Góc ảnh riêng tư của Minh', 'Ảnh lưu riêng làm kỷ niệm cá nhân.', '2026-12-01', 'Hà Nội', null, '11');

-- Stories for Family 5
insert into memories (created_by, family_id, album_id, event_id, title, content, memory_date, location_name, tagged_user_ids_json, visibility, status) values
(11, 5, @alb_f5_travel, null, 'Chiều hoàng hôn bên bãi biển Mỹ Khê', 'Lần đầu tiên cả nhà có trọn vẹn 4 ngày nghỉ không vướng bận công việc. Bé An thích nhất lúc xây lâu đài cát cùng bố, còn mẹ thì mê mẩn không khí yên bình ở Hội An buổi tối.', '2026-08-12', 'Đà Nẵng', '11,12,13', 'FAMILY', 'ACTIVE'),
(12, 5, @alb_f5_bday, 6, 'Bữa tiệc sinh nhật bất ngờ cho bé An', 'Cả nhà đã bí mật trang trí phòng khách từ chiều. Khi An mở cửa bước vào và thấy chiếc bánh kem cùng bóng bay, ánh mắt con sáng rực khiến bố mẹ hạnh phúc vô cùng.', '2026-11-20', 'Hà Nội', '11,12,13', 'FAMILY', 'ACTIVE'),
(12, 5, @alb_f5_bday, 8, 'Kỷ niệm 12 năm ngày cưới của bố mẹ', 'Mười hai năm trôi qua thật nhanh với bao nhiêu kỷ niệm vui buồn. Cảm ơn gia đình nhỏ luôn là điểm tựa bình yên nhất sau mỗi ngày dài.', '2026-10-15', 'Hồ Tây, Hà Nội', '11,12', 'FAMILY', 'ACTIVE'),
(13, 5, @alb_f5_tet, 9, 'Đêm giao thừa quây quần gói bánh chưng', 'Mùi lá dong thơm lừng và tiếng cười rộn rã quanh bếp lửa đêm 30 luôn là ký ức đẹp nhất mỗi dịp Tết về quê thăm ông bà.', '2026-02-16', 'Nam Định', '11,12,13', 'FAMILY', 'ACTIVE'),
(11, 5, @alb_f5_priv, null, 'Ghi chú riêng kế hoạch bất ngờ cho cả nhà', 'Dự định tiết kiệm thêm cho chuyến du lịch Đà Lạt dịp kỷ niệm năm tới — giữ bí mật chỉ mình tôi xem.', '2026-12-10', 'Hà Nội', '11', 'PRIVATE', 'ACTIVE');

-- ==================== FAMILY 1 (User 5: Văn Luyện Đặng) ====================

insert into media_files (uploaded_by, storage_provider, storage_key, original_name, mime_type, file_size, media_type) values
(5, 'LOCAL_S3_COMPAT', 'seed/f1-1.webp', 'family1-gathering.webp', 'image/webp', 142300, 'IMAGE');
set @mf_f1_1 = last_insert_id();

insert into media_files (uploaded_by, storage_provider, storage_key, original_name, mime_type, file_size, media_type) values
(5, 'LOCAL_S3_COMPAT', 'seed/f1-2.webp', 'family1-travel.webp', 'image/webp', 124500, 'IMAGE');
set @mf_f1_2 = last_insert_id();

insert into memory_albums (family_id, created_by, title, description, cover_media_id, visibility, status) values
(1, 5, 'Khoảnh khắc sum vầy cuối tuần', 'Những bữa cơm ấm áp và buổi dạo chơi cuối tuần của gia đình.', @mf_f1_1, 'FAMILY', 'ACTIVE');
set @alb_f1_1 = last_insert_id();

insert into memory_albums (family_id, created_by, title, description, cover_media_id, visibility, status) values
(1, 5, 'Chuyến đi đáng nhớ', 'Album lưu giữ những hành trình khám phá cùng nhau.', @mf_f1_2, 'FAMILY', 'ACTIVE');
set @alb_f1_2 = last_insert_id();

insert into album_media (album_id, family_id, media_id, uploaded_by, title, caption, taken_date, location_name, event_id, tagged_user_ids_json) values
(@alb_f1_1, 1, @mf_f1_1, 5, 'Bữa tối sum vầy cuối tuần', 'Cả nhà cùng nấu ăn và trò chuyện vui vẻ.', '2026-12-12', 'Nhà riêng', null, '5'),
(@alb_f1_2, 1, @mf_f1_2, 5, 'Chuyến đi biển đầu năm', 'Khung cảnh tuyệt đẹp trong nắng sớm.', '2026-09-02', 'Nha Trang', null, '5');

insert into memories (created_by, family_id, album_id, event_id, title, content, memory_date, location_name, tagged_user_ids_json, visibility, status) values
(5, 1, @alb_f1_1, null, 'Bữa cơm ấm cúng ngày cuối tuần', 'Không gì quý hơn những buổi tối cuối tuần cả gia đình cùng vào bếp và chia sẻ những câu chuyện nhỏ trong tuần.', '2026-12-12', 'Nhà riêng', '5', 'FAMILY', 'ACTIVE'),
(5, 1, @alb_f1_2, null, 'Kế hoạch du lịch mùa hè của cả nhà', 'Ghi chú lại những địa điểm đẹp muốn đưa cả nhà đi trong kỳ nghỉ sắp tới.', '2026-12-18', 'Việt Nam', '5', 'PRIVATE', 'ACTIVE');
