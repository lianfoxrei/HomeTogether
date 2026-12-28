-- =====================================================================
-- HomeTogether Mega Sample Data (30 Users, 8 Families, 5 Genealogies)
-- Password for ALL sample accounts: 12345678
-- Strictly preserves the 3 SUPER_ADMIN accounts:
--   admin@hometogether.vn, luyen28042006@gmail.com, lianfoxrei@gmail.com
-- =====================================================================
SET NAMES utf8mb4;

-- 0. Rename 3rd SUPER_ADMIN email: lianfozrei@gmail.com -> lianfoxrei@gmail.com
UPDATE users SET email = 'lianfoxrei@gmail.com', username = 'lianfoxrei', full_name = 'Lian Foxrei' WHERE email = 'lianfozrei@gmail.com';

-- Reuse verified BCrypt hash of "12345678" from existing account
SET @pwd_hash = (SELECT password_hash FROM users WHERE email = 'minh.nguyen@hometogether.vn' LIMIT 1);
SET @pwd_hash = COALESCE(@pwd_hash, (SELECT password_hash FROM users WHERE password_hash IS NOT NULL LIMIT 1));

-- 1. Seed 30 Regular Users
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'minh.nguyen@hometogether.vn', 'minhnguyen', @pwd_hash, 'Nguyễn Văn Minh', '1986-04-12', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'minh.nguyen@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'lan.tran@hometogether.vn', 'lantran', @pwd_hash, 'Trần Thị Lan', '1988-09-25', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'lan.tran@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'an.nguyen@hometogether.vn', 'annguyen', @pwd_hash, 'Nguyễn Minh An', '2012-06-18', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'an.nguyen@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'hung.nguyen@hometogether.vn', 'hungnguyen', @pwd_hash, 'Nguyễn Văn Hùng', '1983-02-14', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'hung.nguyen@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'hoa.le@hometogether.vn', 'hoale', @pwd_hash, 'Lê Thị Hoa', '1985-11-03', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'hoa.le@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'vy.nguyen@hometogether.vn', 'vynguyen', @pwd_hash, 'Nguyễn Thảo Vy', '2011-08-22', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'vy.nguyen@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'tuan.le@hometogether.vn', 'tuanle', @pwd_hash, 'Lê Minh Tuấn', '1984-03-19', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'tuan.le@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'mai.pham@hometogether.vn', 'maipham', @pwd_hash, 'Phạm Ngọc Mai', '1987-07-08', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'mai.pham@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'khoa.le@hometogether.vn', 'khoale', @pwd_hash, 'Lê Anh Khoa', '2013-01-30', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'khoa.le@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'nam.tran@hometogether.vn', 'namtran', @pwd_hash, 'Trần Quốc Nam', '1982-12-05', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'nam.tran@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'huong.vu@hometogether.vn', 'huongvu', @pwd_hash, 'Vũ Thu Hương', '1984-05-21', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'huong.vu@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'linh.tran@hometogether.vn', 'linhtran', @pwd_hash, 'Trần Khánh Linh', '2009-10-14', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'linh.tran@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'duc.pham@hometogether.vn', 'ducpham', @pwd_hash, 'Phạm Hoàng Đức', '1979-08-09', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'duc.pham@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'thuy.do@hometogether.vn', 'thuydo', @pwd_hash, 'Đỗ Thanh Thủy', '1981-04-28', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'thuy.do@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'long.pham@hometogether.vn', 'longpham', @pwd_hash, 'Phạm Gia Long', '2005-03-11', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'long.pham@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'quang.hoang@hometogether.vn', 'quanghoang', @pwd_hash, 'Hoàng Nhật Quang', '1980-06-16', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'quang.hoang@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'nga.bui@hometogether.vn', 'ngabui', @pwd_hash, 'Bùi Thúy Nga', '1983-01-24', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'nga.bui@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'nhi.hoang@hometogether.vn', 'nhihoang', @pwd_hash, 'Hoàng Yến Nhi', '2010-11-19', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'nhi.hoang@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'son.dang@hometogether.vn', 'sondang', @pwd_hash, 'Đặng Thái Sơn', '1978-09-02', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'son.dang@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'hanh.ngo@hometogether.vn', 'hanhngo', @pwd_hash, 'Ngô Mỹ Hạnh', '1980-12-17', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'hanh.ngo@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'duy.dang@hometogether.vn', 'duydang', @pwd_hash, 'Đặng Bảo Duy', '2004-07-04', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'duy.dang@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'thanh.vu@hometogether.vn', 'thanhvu', @pwd_hash, 'Vũ Văn Thành', '1956-05-10', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'thanh.vu@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'lanh.pham@hometogether.vn', 'lanhpham', @pwd_hash, 'Phạm Thị Lành', '1959-08-20', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'lanh.pham@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'hai.bui@hometogether.vn', 'haibui', @pwd_hash, 'Bùi Quang Hải', '1989-02-27', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'hai.bui@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'trang.dinh@hometogether.vn', 'trangdinh', @pwd_hash, 'Đinh Huyền Trang', '1991-06-13', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'trang.dinh@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'phuc.bui@hometogether.vn', 'phucbui', @pwd_hash, 'Bùi Thiên Phúc', '2018-04-09', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'phuc.bui@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'cuong.ly@hometogether.vn', 'cuongly', @pwd_hash, 'Lý Mạnh Cường', '1987-10-01', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'cuong.ly@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'yen.cao@hometogether.vn', 'yencao', @pwd_hash, 'Cao Hải Yến', '1990-03-15', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'yen.cao@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'kiet.ly@hometogether.vn', 'kietly', @pwd_hash, 'Lý Tuấn Kiệt', '2016-12-22', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'kiet.ly@hometogether.vn');
INSERT INTO users (email, username, password_hash, full_name, date_of_birth, status, system_role, email_verified_at)
SELECT 'khach.moi@hometogether.vn', 'khachmoi', @pwd_hash, 'Nguyễn Khách Mới', '1995-05-05', 'ACTIVE', 'USER', UTC_TIMESTAMP(3)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'khach.moi@hometogether.vn');

-- 2. Seed 8 Active Families & Members (ADMIN = Default Representative)
SET @u_own = (SELECT id FROM users WHERE email = 'lan.tran@hometogether.vn' LIMIT 1);
SET @u_adm = (SELECT id FROM users WHERE email = 'minh.nguyen@hometogether.vn' LIMIT 1);
INSERT INTO families (name, description, created_by, default_representative_user_id, status)
SELECT 'Gia đình Nguyễn Minh', 'Tổ ấm nhỏ của Minh, Lan và bé An tại Hà Nội.', @u_own, @u_adm, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM families WHERE name = 'Gia đình Nguyễn Minh' AND deleted_at IS NULL);
SET @fam_1 = (SELECT id FROM families WHERE name = 'Gia đình Nguyễn Minh' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1);
SET @um = (SELECT id FROM users WHERE email = 'lan.tran@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_1, @um, 'OWNER', 0, 'MOTHER', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_1 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_1 AND user_id = @um) AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_1 AND role = 'OWNER' AND status = 'ACTIVE');
SET @um = (SELECT id FROM users WHERE email = 'minh.nguyen@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_1, @um, 'ADMIN', 1, 'FATHER', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_1 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_1 AND user_id = @um) AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_1 AND is_admin = 1 AND status = 'ACTIVE');
SET @um = (SELECT id FROM users WHERE email = 'an.nguyen@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_1, @um, 'MEMBER', 0, 'BIOLOGICAL_CHILD', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_1 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_1 AND user_id = @um);
SET @u_own = (SELECT id FROM users WHERE email = 'hung.nguyen@hometogether.vn' LIMIT 1);
SET @u_adm = (SELECT id FROM users WHERE email = 'hung.nguyen@hometogether.vn' LIMIT 1);
INSERT INTO families (name, description, created_by, default_representative_user_id, status)
SELECT 'Gia đình Nguyễn Hùng', 'Gia đình anh Hùng, chị Hoa và bé Vy tại Đà Nẵng.', @u_own, @u_adm, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM families WHERE name = 'Gia đình Nguyễn Hùng' AND deleted_at IS NULL);
SET @fam_2 = (SELECT id FROM families WHERE name = 'Gia đình Nguyễn Hùng' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1);
SET @um = (SELECT id FROM users WHERE email = 'hung.nguyen@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_2, @um, 'OWNER', 1, 'FATHER', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_2 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_2 AND user_id = @um) AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_2 AND role = 'OWNER' AND status = 'ACTIVE') AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_2 AND is_admin = 1 AND status = 'ACTIVE');
SET @um = (SELECT id FROM users WHERE email = 'hoa.le@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_2, @um, 'MEMBER', 0, 'MOTHER', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_2 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_2 AND user_id = @um);
SET @um = (SELECT id FROM users WHERE email = 'vy.nguyen@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_2, @um, 'MEMBER', 0, 'BIOLOGICAL_CHILD', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_2 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_2 AND user_id = @um);
SET @u_own = (SELECT id FROM users WHERE email = 'nam.tran@hometogether.vn' LIMIT 1);
SET @u_adm = (SELECT id FROM users WHERE email = 'nam.tran@hometogether.vn' LIMIT 1);
INSERT INTO families (name, description, created_by, default_representative_user_id, status)
SELECT 'Gia đình Ngoại Trần', 'Không gian chung bên ngoại của gia đình họ Trần tại Hải Phòng.', @u_own, @u_adm, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM families WHERE name = 'Gia đình Ngoại Trần' AND deleted_at IS NULL);
SET @fam_3 = (SELECT id FROM families WHERE name = 'Gia đình Ngoại Trần' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1);
SET @um = (SELECT id FROM users WHERE email = 'nam.tran@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_3, @um, 'OWNER', 1, 'FATHER', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_3 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_3 AND user_id = @um) AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_3 AND role = 'OWNER' AND status = 'ACTIVE') AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_3 AND is_admin = 1 AND status = 'ACTIVE');
SET @um = (SELECT id FROM users WHERE email = 'huong.vu@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_3, @um, 'MEMBER', 0, 'MOTHER', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_3 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_3 AND user_id = @um);
SET @um = (SELECT id FROM users WHERE email = 'linh.tran@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_3, @um, 'MEMBER', 0, 'BIOLOGICAL_CHILD', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_3 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_3 AND user_id = @um);
SET @u_own = (SELECT id FROM users WHERE email = 'tuan.le@hometogether.vn' LIMIT 1);
SET @u_adm = (SELECT id FROM users WHERE email = 'tuan.le@hometogether.vn' LIMIT 1);
INSERT INTO families (name, description, created_by, default_representative_user_id, status)
SELECT 'Gia đình Lê Tuấn', 'Gia đình anh Tuấn, chị Mai và bé Khoa tại TP. Hồ Chí Minh.', @u_own, @u_adm, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM families WHERE name = 'Gia đình Lê Tuấn' AND deleted_at IS NULL);
SET @fam_4 = (SELECT id FROM families WHERE name = 'Gia đình Lê Tuấn' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1);
SET @um = (SELECT id FROM users WHERE email = 'tuan.le@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_4, @um, 'OWNER', 1, 'FATHER', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_4 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_4 AND user_id = @um) AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_4 AND role = 'OWNER' AND status = 'ACTIVE') AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_4 AND is_admin = 1 AND status = 'ACTIVE');
SET @um = (SELECT id FROM users WHERE email = 'mai.pham@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_4, @um, 'MEMBER', 0, 'MOTHER', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_4 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_4 AND user_id = @um);
SET @um = (SELECT id FROM users WHERE email = 'khoa.le@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_4, @um, 'MEMBER', 0, 'BIOLOGICAL_CHILD', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_4 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_4 AND user_id = @um);
SET @u_own = (SELECT id FROM users WHERE email = 'duc.pham@hometogether.vn' LIMIT 1);
SET @u_adm = (SELECT id FROM users WHERE email = 'duc.pham@hometogether.vn' LIMIT 1);
INSERT INTO families (name, description, created_by, default_representative_user_id, status)
SELECT 'Gia đình Phạm Đức', 'Gia đình anh Đức, chị Thủy và Long tại Huế.', @u_own, @u_adm, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM families WHERE name = 'Gia đình Phạm Đức' AND deleted_at IS NULL);
SET @fam_5 = (SELECT id FROM families WHERE name = 'Gia đình Phạm Đức' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1);
SET @um = (SELECT id FROM users WHERE email = 'duc.pham@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_5, @um, 'OWNER', 1, 'FATHER', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_5 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_5 AND user_id = @um) AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_5 AND role = 'OWNER' AND status = 'ACTIVE') AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_5 AND is_admin = 1 AND status = 'ACTIVE');
SET @um = (SELECT id FROM users WHERE email = 'thuy.do@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_5, @um, 'MEMBER', 0, 'MOTHER', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_5 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_5 AND user_id = @um);
SET @um = (SELECT id FROM users WHERE email = 'long.pham@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_5, @um, 'MEMBER', 0, 'BIOLOGICAL_CHILD', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_5 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_5 AND user_id = @um);
SET @u_own = (SELECT id FROM users WHERE email = 'quang.hoang@hometogether.vn' LIMIT 1);
SET @u_adm = (SELECT id FROM users WHERE email = 'quang.hoang@hometogether.vn' LIMIT 1);
INSERT INTO families (name, description, created_by, default_representative_user_id, status)
SELECT 'Gia đình Hoàng Quang', 'Gia đình anh Quang, chị Nga và bé Nhi tại Cần Thơ.', @u_own, @u_adm, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM families WHERE name = 'Gia đình Hoàng Quang' AND deleted_at IS NULL);
SET @fam_6 = (SELECT id FROM families WHERE name = 'Gia đình Hoàng Quang' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1);
SET @um = (SELECT id FROM users WHERE email = 'quang.hoang@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_6, @um, 'OWNER', 1, 'FATHER', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_6 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_6 AND user_id = @um) AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_6 AND role = 'OWNER' AND status = 'ACTIVE') AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_6 AND is_admin = 1 AND status = 'ACTIVE');
SET @um = (SELECT id FROM users WHERE email = 'nga.bui@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_6, @um, 'MEMBER', 0, 'MOTHER', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_6 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_6 AND user_id = @um);
SET @um = (SELECT id FROM users WHERE email = 'nhi.hoang@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_6, @um, 'MEMBER', 0, 'BIOLOGICAL_CHILD', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_6 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_6 AND user_id = @um);
SET @u_own = (SELECT id FROM users WHERE email = 'son.dang@hometogether.vn' LIMIT 1);
SET @u_adm = (SELECT id FROM users WHERE email = 'son.dang@hometogether.vn' LIMIT 1);
INSERT INTO families (name, description, created_by, default_representative_user_id, status)
SELECT 'Gia đình Đặng Sơn', 'Gia đình anh Sơn, chị Hạnh, ông bà Thành Lành và Duy tại Nam Định.', @u_own, @u_adm, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM families WHERE name = 'Gia đình Đặng Sơn' AND deleted_at IS NULL);
SET @fam_7 = (SELECT id FROM families WHERE name = 'Gia đình Đặng Sơn' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1);
SET @um = (SELECT id FROM users WHERE email = 'son.dang@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_7, @um, 'OWNER', 1, 'FATHER', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_7 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_7 AND user_id = @um) AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_7 AND role = 'OWNER' AND status = 'ACTIVE') AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_7 AND is_admin = 1 AND status = 'ACTIVE');
SET @um = (SELECT id FROM users WHERE email = 'hanh.ngo@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_7, @um, 'MEMBER', 0, 'MOTHER', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_7 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_7 AND user_id = @um);
SET @um = (SELECT id FROM users WHERE email = 'duy.dang@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_7, @um, 'MEMBER', 0, 'BIOLOGICAL_CHILD', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_7 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_7 AND user_id = @um);
SET @um = (SELECT id FROM users WHERE email = 'thanh.vu@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_7, @um, 'MEMBER', 0, 'GRANDFATHER', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_7 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_7 AND user_id = @um);
SET @um = (SELECT id FROM users WHERE email = 'lanh.pham@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_7, @um, 'MEMBER', 0, 'GRANDMOTHER', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_7 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_7 AND user_id = @um);
SET @u_own = (SELECT id FROM users WHERE email = 'hai.bui@hometogether.vn' LIMIT 1);
SET @u_adm = (SELECT id FROM users WHERE email = 'hai.bui@hometogether.vn' LIMIT 1);
INSERT INTO families (name, description, created_by, default_representative_user_id, status)
SELECT 'Gia đình Bùi Hải', 'Gia đình trẻ anh Hải, chị Trang, bé Phúc cùng anh Cường, chị Yến tại Nha Trang.', @u_own, @u_adm, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM families WHERE name = 'Gia đình Bùi Hải' AND deleted_at IS NULL);
SET @fam_8 = (SELECT id FROM families WHERE name = 'Gia đình Bùi Hải' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1);
SET @um = (SELECT id FROM users WHERE email = 'hai.bui@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_8, @um, 'OWNER', 1, 'FATHER', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_8 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_8 AND user_id = @um) AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_8 AND role = 'OWNER' AND status = 'ACTIVE') AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_8 AND is_admin = 1 AND status = 'ACTIVE');
SET @um = (SELECT id FROM users WHERE email = 'trang.dinh@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_8, @um, 'MEMBER', 0, 'MOTHER', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_8 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_8 AND user_id = @um);
SET @um = (SELECT id FROM users WHERE email = 'phuc.bui@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_8, @um, 'MEMBER', 0, 'BIOLOGICAL_CHILD', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_8 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_8 AND user_id = @um);
SET @um = (SELECT id FROM users WHERE email = 'cuong.ly@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_8, @um, 'MEMBER', 0, 'UNCLE_YOUNGER', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_8 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_8 AND user_id = @um);
SET @um = (SELECT id FROM users WHERE email = 'yen.cao@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_8, @um, 'MEMBER', 0, 'AUNT_MATERNAL', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_8 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_8 AND user_id = @um);
SET @um = (SELECT id FROM users WHERE email = 'kiet.ly@hometogether.vn' LIMIT 1);
INSERT INTO family_members (family_id, user_id, role, is_admin, family_title, status, joined_at)
SELECT @fam_8, @um, 'MEMBER', 0, 'BIOLOGICAL_CHILD', 'ACTIVE', UTC_TIMESTAMP(3)
WHERE @fam_8 IS NOT NULL AND @um IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = @fam_8 AND user_id = @um);

-- 3. Seed 5 Active Genealogies + Links + Sample Persons/Posts/Events/Albums
SET @go = (SELECT id FROM users WHERE email = 'minh.nguyen@hometogether.vn' LIMIT 1);
INSERT INTO genealogies (name, description, created_by, owner_user_id, status)
SELECT 'Gia phả dòng họ Nguyễn', 'Lưu giữ cội nguồn và kết nối các thế hệ con cháu dòng họ Nguyễn.', @go, @go, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM genealogies WHERE name = 'Gia phả dòng họ Nguyễn' AND deleted_at IS NULL);
SET @gen_1 = (SELECT id FROM genealogies WHERE name = 'Gia phả dòng họ Nguyễn' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1);
SET @frep = (SELECT default_representative_user_id FROM families WHERE id = @fam_1);
INSERT INTO genealogy_families (genealogy_id, family_id, representative_user_id, relationship_label, linked_by, status)
SELECT @gen_1, @fam_1, @frep, 'Chi trưởng Hà Nội', @go, 'ACTIVE'
WHERE @gen_1 IS NOT NULL AND @fam_1 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM genealogy_families WHERE genealogy_id = @gen_1 AND family_id = @fam_1);
SET @frep = (SELECT default_representative_user_id FROM families WHERE id = @fam_2);
INSERT INTO genealogy_families (genealogy_id, family_id, representative_user_id, relationship_label, linked_by, status)
SELECT @gen_1, @fam_2, @frep, 'Chi hai Đà Nẵng', @go, 'ACTIVE'
WHERE @gen_1 IS NOT NULL AND @fam_2 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM genealogy_families WHERE genealogy_id = @gen_1 AND family_id = @fam_2);
SET @go = (SELECT id FROM users WHERE email = 'nam.tran@hometogether.vn' LIMIT 1);
INSERT INTO genealogies (name, description, created_by, owner_user_id, status)
SELECT 'Gia phả dòng họ Trần Hải Phòng', 'Phả hệ họ Trần gốc Hải Phòng từ đời cụ tổ năm 1920.', @go, @go, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM genealogies WHERE name = 'Gia phả dòng họ Trần Hải Phòng' AND deleted_at IS NULL);
SET @gen_2 = (SELECT id FROM genealogies WHERE name = 'Gia phả dòng họ Trần Hải Phòng' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1);
SET @frep = (SELECT default_representative_user_id FROM families WHERE id = @fam_3);
INSERT INTO genealogy_families (genealogy_id, family_id, representative_user_id, relationship_label, linked_by, status)
SELECT @gen_2, @fam_3, @frep, 'Chi chính Hải Phòng', @go, 'ACTIVE'
WHERE @gen_2 IS NOT NULL AND @fam_3 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM genealogy_families WHERE genealogy_id = @gen_2 AND family_id = @fam_3);
INSERT INTO genealogy_persons (genealogy_id, full_name, gender, birth_order, birth_date, is_living, created_by)
SELECT @gen_2, 'Cụ Tổ Đời 1 - dòng họ', 'MALE', 1, '1932-03-10', 0, @go
WHERE @gen_2 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM genealogy_persons WHERE genealogy_id = @gen_2 AND deleted_at IS NULL);
INSERT INTO genealogy_posts (genealogy_id, title, summary, content, status, pinned, created_by)
SELECT @gen_2, 'Lời mở đầu Gia phả dòng họ Trần Hải Phòng', 'Giới thiệu nguồn gốc và truyền thống dòng họ', 'Lưu giữ ký ức, gia phong và kết nối các thế hệ con cháu.', 'PUBLISHED', 1, @go
WHERE @gen_2 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM genealogy_posts WHERE genealogy_id = @gen_2 AND deleted_at IS NULL);
INSERT INTO genealogy_library_albums (genealogy_id, title, description, created_by)
SELECT @gen_2, 'Album Kỷ niệm dòng họ', 'Hình ảnh họp mặt và lễ giỗ tổ hàng năm', @go
WHERE @gen_2 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM genealogy_library_albums WHERE genealogy_id = @gen_2 AND deleted_at IS NULL);
SET @go = (SELECT id FROM users WHERE email = 'tuan.le@hometogether.vn' LIMIT 1);
INSERT INTO genealogies (name, description, created_by, owner_user_id, status)
SELECT 'Gia phả dòng họ Lê Miền Nam', 'Ghi chép truyền thống hiếu học dòng họ Lê.', @go, @go, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM genealogies WHERE name = 'Gia phả dòng họ Lê Miền Nam' AND deleted_at IS NULL);
SET @gen_3 = (SELECT id FROM genealogies WHERE name = 'Gia phả dòng họ Lê Miền Nam' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1);
SET @frep = (SELECT default_representative_user_id FROM families WHERE id = @fam_4);
INSERT INTO genealogy_families (genealogy_id, family_id, representative_user_id, relationship_label, linked_by, status)
SELECT @gen_3, @fam_4, @frep, 'Chi TP.HCM', @go, 'ACTIVE'
WHERE @gen_3 IS NOT NULL AND @fam_4 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM genealogy_families WHERE genealogy_id = @gen_3 AND family_id = @fam_4);
SET @frep = (SELECT default_representative_user_id FROM families WHERE id = @fam_5);
INSERT INTO genealogy_families (genealogy_id, family_id, representative_user_id, relationship_label, linked_by, status)
SELECT @gen_3, @fam_5, @frep, 'Chi thông gia Huế', @go, 'ACTIVE'
WHERE @gen_3 IS NOT NULL AND @fam_5 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM genealogy_families WHERE genealogy_id = @gen_3 AND family_id = @fam_5);
INSERT INTO genealogy_persons (genealogy_id, full_name, gender, birth_order, birth_date, is_living, created_by)
SELECT @gen_3, 'Cụ Tổ Đời 1 - dòng họ', 'MALE', 1, '1932-03-10', 0, @go
WHERE @gen_3 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM genealogy_persons WHERE genealogy_id = @gen_3 AND deleted_at IS NULL);
INSERT INTO genealogy_posts (genealogy_id, title, summary, content, status, pinned, created_by)
SELECT @gen_3, 'Lời mở đầu Gia phả dòng họ Lê Miền Nam', 'Giới thiệu nguồn gốc và truyền thống dòng họ', 'Lưu giữ ký ức, gia phong và kết nối các thế hệ con cháu.', 'PUBLISHED', 1, @go
WHERE @gen_3 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM genealogy_posts WHERE genealogy_id = @gen_3 AND deleted_at IS NULL);
INSERT INTO genealogy_library_albums (genealogy_id, title, description, created_by)
SELECT @gen_3, 'Album Kỷ niệm dòng họ', 'Hình ảnh họp mặt và lễ giỗ tổ hàng năm', @go
WHERE @gen_3 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM genealogy_library_albums WHERE genealogy_id = @gen_3 AND deleted_at IS NULL);
SET @go = (SELECT id FROM users WHERE email = 'quang.hoang@hometogether.vn' LIMIT 1);
INSERT INTO genealogies (name, description, created_by, owner_user_id, status)
SELECT 'Gia phả dòng họ Hoàng Cần Thơ', 'Kết nối con cháu dòng họ Hoàng vùng Tây Nam Bộ.', @go, @go, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM genealogies WHERE name = 'Gia phả dòng họ Hoàng Cần Thơ' AND deleted_at IS NULL);
SET @gen_4 = (SELECT id FROM genealogies WHERE name = 'Gia phả dòng họ Hoàng Cần Thơ' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1);
SET @frep = (SELECT default_representative_user_id FROM families WHERE id = @fam_6);
INSERT INTO genealogy_families (genealogy_id, family_id, representative_user_id, relationship_label, linked_by, status)
SELECT @gen_4, @fam_6, @frep, 'Chi Cần Thơ', @go, 'ACTIVE'
WHERE @gen_4 IS NOT NULL AND @fam_6 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM genealogy_families WHERE genealogy_id = @gen_4 AND family_id = @fam_6);
INSERT INTO genealogy_persons (genealogy_id, full_name, gender, birth_order, birth_date, is_living, created_by)
SELECT @gen_4, 'Cụ Tổ Đời 1 - dòng họ', 'MALE', 1, '1932-03-10', 0, @go
WHERE @gen_4 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM genealogy_persons WHERE genealogy_id = @gen_4 AND deleted_at IS NULL);
INSERT INTO genealogy_posts (genealogy_id, title, summary, content, status, pinned, created_by)
SELECT @gen_4, 'Lời mở đầu Gia phả dòng họ Hoàng Cần Thơ', 'Giới thiệu nguồn gốc và truyền thống dòng họ', 'Lưu giữ ký ức, gia phong và kết nối các thế hệ con cháu.', 'PUBLISHED', 1, @go
WHERE @gen_4 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM genealogy_posts WHERE genealogy_id = @gen_4 AND deleted_at IS NULL);
INSERT INTO genealogy_library_albums (genealogy_id, title, description, created_by)
SELECT @gen_4, 'Album Kỷ niệm dòng họ', 'Hình ảnh họp mặt và lễ giỗ tổ hàng năm', @go
WHERE @gen_4 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM genealogy_library_albums WHERE genealogy_id = @gen_4 AND deleted_at IS NULL);
SET @go = (SELECT id FROM users WHERE email = 'son.dang@hometogether.vn' LIMIT 1);
INSERT INTO genealogies (name, description, created_by, owner_user_id, status)
SELECT 'Gia phả dòng họ Đặng - Bùi', 'Phả hệ liên kết dòng họ Đặng Nam Định và họ Bùi Nha Trang.', @go, @go, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM genealogies WHERE name = 'Gia phả dòng họ Đặng - Bùi' AND deleted_at IS NULL);
SET @gen_5 = (SELECT id FROM genealogies WHERE name = 'Gia phả dòng họ Đặng - Bùi' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1);
SET @frep = (SELECT default_representative_user_id FROM families WHERE id = @fam_7);
INSERT INTO genealogy_families (genealogy_id, family_id, representative_user_id, relationship_label, linked_by, status)
SELECT @gen_5, @fam_7, @frep, 'Chi gốc Nam Định', @go, 'ACTIVE'
WHERE @gen_5 IS NOT NULL AND @fam_7 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM genealogy_families WHERE genealogy_id = @gen_5 AND family_id = @fam_7);
SET @frep = (SELECT default_representative_user_id FROM families WHERE id = @fam_8);
INSERT INTO genealogy_families (genealogy_id, family_id, representative_user_id, relationship_label, linked_by, status)
SELECT @gen_5, @fam_8, @frep, 'Chi Nha Trang', @go, 'ACTIVE'
WHERE @gen_5 IS NOT NULL AND @fam_8 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM genealogy_families WHERE genealogy_id = @gen_5 AND family_id = @fam_8);
INSERT INTO genealogy_persons (genealogy_id, full_name, gender, birth_order, birth_date, is_living, created_by)
SELECT @gen_5, 'Cụ Tổ Đời 1 - dòng họ', 'MALE', 1, '1932-03-10', 0, @go
WHERE @gen_5 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM genealogy_persons WHERE genealogy_id = @gen_5 AND deleted_at IS NULL);
INSERT INTO genealogy_posts (genealogy_id, title, summary, content, status, pinned, created_by)
SELECT @gen_5, 'Lời mở đầu Gia phả dòng họ Đặng - Bùi', 'Giới thiệu nguồn gốc và truyền thống dòng họ', 'Lưu giữ ký ức, gia phong và kết nối các thế hệ con cháu.', 'PUBLISHED', 1, @go
WHERE @gen_5 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM genealogy_posts WHERE genealogy_id = @gen_5 AND deleted_at IS NULL);
INSERT INTO genealogy_library_albums (genealogy_id, title, description, created_by)
SELECT @gen_5, 'Album Kỷ niệm dòng họ', 'Hình ảnh họp mặt và lễ giỗ tổ hàng năm', @go
WHERE @gen_5 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM genealogy_library_albums WHERE genealogy_id = @gen_5 AND deleted_at IS NULL);
SET @u_nam = (SELECT id FROM users WHERE email = 'nam.tran@hometogether.vn' LIMIT 1);
SET @f1_rep = (SELECT default_representative_user_id FROM families WHERE id = @fam_1);
INSERT INTO genealogy_invitations (genealogy_id, family_id, invited_by, invited_representative_id, relationship_label, status, expires_at)
SELECT @gen_2, @fam_1, @u_nam, @f1_rep, 'Chi thông gia bên ngoại', 'PENDING', DATE_ADD(UTC_TIMESTAMP(3), INTERVAL 7 DAY)
WHERE @gen_2 IS NOT NULL AND @fam_1 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM genealogy_invitations WHERE genealogy_id = @gen_2 AND family_id = @fam_1 AND status = 'PENDING');

-- 4. Seed Multi-Month Finance Transactions (6 Months), Budgets, Goals, Tasks, Events & Memories
SET @cat_inc = (SELECT id FROM finance_categories WHERE type = 'INCOME' AND is_active = 1 ORDER BY id ASC LIMIT 1);
SET @cat_exp1 = (SELECT id FROM finance_categories WHERE type = 'EXPENSE' AND is_active = 1 ORDER BY id ASC LIMIT 1);
SET @cat_exp2 = COALESCE((SELECT id FROM finance_categories WHERE type = 'EXPENSE' AND is_active = 1 ORDER BY id ASC LIMIT 1 OFFSET 1), @cat_exp1);
SET @cat_exp3 = COALESCE((SELECT id FROM finance_categories WHERE type = 'EXPENSE' AND is_active = 1 ORDER BY id ASC LIMIT 1 OFFSET 2), @cat_exp1);
SET @u_minh = (SELECT id FROM users WHERE email = 'minh.nguyen@hometogether.vn' LIMIT 1);
INSERT INTO finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
SELECT @fam_1, @cat_inc, 'INCOME', 'Lương tháng 7 - Gia đình', 'Dữ liệu thu chi định kỳ', 44500000.00, DATE_SUB(CURDATE(), INTERVAL 155 DAY), 'ACTIVE', @u_minh
WHERE @fam_1 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM finance_transactions WHERE family_id = @fam_1 AND title = 'Lương tháng 7 - Gia đình');
INSERT INTO finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
SELECT @fam_1, @cat_exp1, 'EXPENSE', 'Sinh hoạt & ăn uống tháng 7', 'Dữ liệu thu chi định kỳ', 16200000.00, DATE_SUB(CURDATE(), INTERVAL 150 DAY), 'ACTIVE', @u_minh
WHERE @fam_1 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM finance_transactions WHERE family_id = @fam_1 AND title = 'Sinh hoạt & ăn uống tháng 7');
INSERT INTO finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
SELECT @fam_1, @cat_inc, 'INCOME', 'Lương tháng 8 - Gia đình', 'Dữ liệu thu chi định kỳ', 46000000.00, DATE_SUB(CURDATE(), INTERVAL 125 DAY), 'ACTIVE', @u_minh
WHERE @fam_1 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM finance_transactions WHERE family_id = @fam_1 AND title = 'Lương tháng 8 - Gia đình');
INSERT INTO finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
SELECT @fam_1, @cat_exp2, 'EXPENSE', 'Du lịch hè & mua sắm tháng 8', 'Dữ liệu thu chi định kỳ', 22400000.00, DATE_SUB(CURDATE(), INTERVAL 120 DAY), 'ACTIVE', @u_minh
WHERE @fam_1 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM finance_transactions WHERE family_id = @fam_1 AND title = 'Du lịch hè & mua sắm tháng 8');
INSERT INTO finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
SELECT @fam_1, @cat_inc, 'INCOME', 'Lương tháng 9 - Gia đình', 'Dữ liệu thu chi định kỳ', 47000000.00, DATE_SUB(CURDATE(), INTERVAL 95 DAY), 'ACTIVE', @u_minh
WHERE @fam_1 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM finance_transactions WHERE family_id = @fam_1 AND title = 'Lương tháng 9 - Gia đình');
INSERT INTO finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
SELECT @fam_1, @cat_exp3, 'EXPENSE', 'Học phí đầu năm học tháng 9', 'Dữ liệu thu chi định kỳ', 19800000.00, DATE_SUB(CURDATE(), INTERVAL 90 DAY), 'ACTIVE', @u_minh
WHERE @fam_1 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM finance_transactions WHERE family_id = @fam_1 AND title = 'Học phí đầu năm học tháng 9');
SET @u_f = (SELECT id FROM users WHERE email = 'hung.nguyen@hometogether.vn' LIMIT 1);
INSERT INTO finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
SELECT @fam_2, @cat_inc, 'INCOME', 'Thu nhập tháng hiện tại - Gia đình Nguyễn Hùng', 'Lương và thưởng tháng', 37000000.00, DATE_SUB(CURDATE(), INTERVAL 4 DAY), 'ACTIVE', @u_f
WHERE @fam_2 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM finance_transactions WHERE family_id = @fam_2 AND title = 'Thu nhập tháng hiện tại - Gia đình Nguyễn Hùng');
INSERT INTO finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
SELECT @fam_2, @cat_exp1, 'EXPENSE', 'Chi tiêu sinh hoạt tháng - Gia đình Nguyễn Hùng', 'Thực phẩm, điện nước và học tập', 13700000.00, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'ACTIVE', @u_f
WHERE @fam_2 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM finance_transactions WHERE family_id = @fam_2 AND title = 'Chi tiêu sinh hoạt tháng - Gia đình Nguyễn Hùng');
INSERT INTO savings_goals (family_id, name, target_amount, current_amount, target_date, status, created_by)
SELECT @fam_2, 'Quỹ dự phòng & du lịch Gia đình Nguyễn Hùng', 60000000.00, 24000000.00, DATE_ADD(CURDATE(), INTERVAL 180 DAY), 'ACTIVE', @u_f
WHERE @fam_2 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM savings_goals WHERE family_id = @fam_2 AND name = 'Quỹ dự phòng & du lịch Gia đình Nguyễn Hùng');
INSERT INTO family_tasks (family_id, title, description, status, priority, due_at, assigned_to, created_by)
SELECT @fam_2, 'Tổng kết chi tiêu tháng - Gia đình Nguyễn Hùng', 'Rà soát hóa đơn điện nước và tiết kiệm', 'TODO', 'HIGH', DATE_ADD(NOW(), INTERVAL 2 DAY), @u_f, @u_f
WHERE @fam_2 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_tasks WHERE family_id = @fam_2 AND title = 'Tổng kết chi tiêu tháng - Gia đình Nguyễn Hùng');
INSERT INTO family_events (family_id, title, description, start_at, end_at, location, status, created_by)
SELECT @fam_2, 'Bữa cơm sum họp cuối tuần - Gia đình Nguyễn Hùng', 'Gặp gỡ trò chuyện cuối tuần cùng cả nhà', DATE_ADD(NOW(), INTERVAL 4 DAY), DATE_ADD(DATE_ADD(NOW(), INTERVAL 4 DAY), INTERVAL 3 HOUR), 'Tại nhà', 'ACTIVE', @u_f
WHERE @fam_2 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_events WHERE family_id = @fam_2 AND title = 'Bữa cơm sum họp cuối tuần - Gia đình Nguyễn Hùng');
INSERT INTO memories (family_id, created_by, title, content, memory_date, visibility, status)
SELECT @fam_2, @u_f, 'Khoảnh khắc ấm áp - Gia đình Nguyễn Hùng', 'Cả nhà cùng nấu bữa tối, chia sẻ chuyện học tập và kế hoạch năm mới.', DATE_SUB(CURDATE(), INTERVAL 6 DAY), 'FAMILY', 'ACTIVE'
WHERE @fam_2 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM memories WHERE family_id = @fam_2 AND title = 'Khoảnh khắc ấm áp - Gia đình Nguyễn Hùng');
SET @u_f = (SELECT id FROM users WHERE email = 'nam.tran@hometogether.vn' LIMIT 1);
INSERT INTO finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
SELECT @fam_3, @cat_inc, 'INCOME', 'Thu nhập tháng hiện tại - Gia đình Ngoại Trần', 'Lương và thưởng tháng', 39500000.00, DATE_SUB(CURDATE(), INTERVAL 4 DAY), 'ACTIVE', @u_f
WHERE @fam_3 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM finance_transactions WHERE family_id = @fam_3 AND title = 'Thu nhập tháng hiện tại - Gia đình Ngoại Trần');
INSERT INTO finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
SELECT @fam_3, @cat_exp1, 'EXPENSE', 'Chi tiêu sinh hoạt tháng - Gia đình Ngoại Trần', 'Thực phẩm, điện nước và học tập', 14800000.00, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'ACTIVE', @u_f
WHERE @fam_3 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM finance_transactions WHERE family_id = @fam_3 AND title = 'Chi tiêu sinh hoạt tháng - Gia đình Ngoại Trần');
INSERT INTO savings_goals (family_id, name, target_amount, current_amount, target_date, status, created_by)
SELECT @fam_3, 'Quỹ dự phòng & du lịch Gia đình Ngoại Trần', 65000000.00, 27000000.00, DATE_ADD(CURDATE(), INTERVAL 180 DAY), 'ACTIVE', @u_f
WHERE @fam_3 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM savings_goals WHERE family_id = @fam_3 AND name = 'Quỹ dự phòng & du lịch Gia đình Ngoại Trần');
INSERT INTO family_tasks (family_id, title, description, status, priority, due_at, assigned_to, created_by)
SELECT @fam_3, 'Tổng kết chi tiêu tháng - Gia đình Ngoại Trần', 'Rà soát hóa đơn điện nước và tiết kiệm', 'TODO', 'HIGH', DATE_ADD(NOW(), INTERVAL 3 DAY), @u_f, @u_f
WHERE @fam_3 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_tasks WHERE family_id = @fam_3 AND title = 'Tổng kết chi tiêu tháng - Gia đình Ngoại Trần');
INSERT INTO family_events (family_id, title, description, start_at, end_at, location, status, created_by)
SELECT @fam_3, 'Bữa cơm sum họp cuối tuần - Gia đình Ngoại Trần', 'Gặp gỡ trò chuyện cuối tuần cùng cả nhà', DATE_ADD(NOW(), INTERVAL 5 DAY), DATE_ADD(DATE_ADD(NOW(), INTERVAL 5 DAY), INTERVAL 3 HOUR), 'Tại nhà', 'ACTIVE', @u_f
WHERE @fam_3 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_events WHERE family_id = @fam_3 AND title = 'Bữa cơm sum họp cuối tuần - Gia đình Ngoại Trần');
INSERT INTO memories (family_id, created_by, title, content, memory_date, visibility, status)
SELECT @fam_3, @u_f, 'Khoảnh khắc ấm áp - Gia đình Ngoại Trần', 'Cả nhà cùng nấu bữa tối, chia sẻ chuyện học tập và kế hoạch năm mới.', DATE_SUB(CURDATE(), INTERVAL 9 DAY), 'FAMILY', 'ACTIVE'
WHERE @fam_3 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM memories WHERE family_id = @fam_3 AND title = 'Khoảnh khắc ấm áp - Gia đình Ngoại Trần');
SET @u_f = (SELECT id FROM users WHERE email = 'tuan.le@hometogether.vn' LIMIT 1);
INSERT INTO finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
SELECT @fam_4, @cat_inc, 'INCOME', 'Thu nhập tháng hiện tại - Gia đình Lê Tuấn', 'Lương và thưởng tháng', 42000000.00, DATE_SUB(CURDATE(), INTERVAL 4 DAY), 'ACTIVE', @u_f
WHERE @fam_4 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM finance_transactions WHERE family_id = @fam_4 AND title = 'Thu nhập tháng hiện tại - Gia đình Lê Tuấn');
INSERT INTO finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
SELECT @fam_4, @cat_exp1, 'EXPENSE', 'Chi tiêu sinh hoạt tháng - Gia đình Lê Tuấn', 'Thực phẩm, điện nước và học tập', 15900000.00, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'ACTIVE', @u_f
WHERE @fam_4 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM finance_transactions WHERE family_id = @fam_4 AND title = 'Chi tiêu sinh hoạt tháng - Gia đình Lê Tuấn');
INSERT INTO savings_goals (family_id, name, target_amount, current_amount, target_date, status, created_by)
SELECT @fam_4, 'Quỹ dự phòng & du lịch Gia đình Lê Tuấn', 70000000.00, 30000000.00, DATE_ADD(CURDATE(), INTERVAL 180 DAY), 'ACTIVE', @u_f
WHERE @fam_4 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM savings_goals WHERE family_id = @fam_4 AND name = 'Quỹ dự phòng & du lịch Gia đình Lê Tuấn');
INSERT INTO family_tasks (family_id, title, description, status, priority, due_at, assigned_to, created_by)
SELECT @fam_4, 'Tổng kết chi tiêu tháng - Gia đình Lê Tuấn', 'Rà soát hóa đơn điện nước và tiết kiệm', 'TODO', 'HIGH', DATE_ADD(NOW(), INTERVAL 4 DAY), @u_f, @u_f
WHERE @fam_4 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_tasks WHERE family_id = @fam_4 AND title = 'Tổng kết chi tiêu tháng - Gia đình Lê Tuấn');
INSERT INTO family_events (family_id, title, description, start_at, end_at, location, status, created_by)
SELECT @fam_4, 'Bữa cơm sum họp cuối tuần - Gia đình Lê Tuấn', 'Gặp gỡ trò chuyện cuối tuần cùng cả nhà', DATE_ADD(NOW(), INTERVAL 6 DAY), DATE_ADD(DATE_ADD(NOW(), INTERVAL 6 DAY), INTERVAL 3 HOUR), 'Tại nhà', 'ACTIVE', @u_f
WHERE @fam_4 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_events WHERE family_id = @fam_4 AND title = 'Bữa cơm sum họp cuối tuần - Gia đình Lê Tuấn');
INSERT INTO memories (family_id, created_by, title, content, memory_date, visibility, status)
SELECT @fam_4, @u_f, 'Khoảnh khắc ấm áp - Gia đình Lê Tuấn', 'Cả nhà cùng nấu bữa tối, chia sẻ chuyện học tập và kế hoạch năm mới.', DATE_SUB(CURDATE(), INTERVAL 12 DAY), 'FAMILY', 'ACTIVE'
WHERE @fam_4 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM memories WHERE family_id = @fam_4 AND title = 'Khoảnh khắc ấm áp - Gia đình Lê Tuấn');
SET @u_f = (SELECT id FROM users WHERE email = 'duc.pham@hometogether.vn' LIMIT 1);
INSERT INTO finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
SELECT @fam_5, @cat_inc, 'INCOME', 'Thu nhập tháng hiện tại - Gia đình Phạm Đức', 'Lương và thưởng tháng', 44500000.00, DATE_SUB(CURDATE(), INTERVAL 4 DAY), 'ACTIVE', @u_f
WHERE @fam_5 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM finance_transactions WHERE family_id = @fam_5 AND title = 'Thu nhập tháng hiện tại - Gia đình Phạm Đức');
INSERT INTO finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
SELECT @fam_5, @cat_exp1, 'EXPENSE', 'Chi tiêu sinh hoạt tháng - Gia đình Phạm Đức', 'Thực phẩm, điện nước và học tập', 17000000.00, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'ACTIVE', @u_f
WHERE @fam_5 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM finance_transactions WHERE family_id = @fam_5 AND title = 'Chi tiêu sinh hoạt tháng - Gia đình Phạm Đức');
INSERT INTO savings_goals (family_id, name, target_amount, current_amount, target_date, status, created_by)
SELECT @fam_5, 'Quỹ dự phòng & du lịch Gia đình Phạm Đức', 75000000.00, 33000000.00, DATE_ADD(CURDATE(), INTERVAL 180 DAY), 'ACTIVE', @u_f
WHERE @fam_5 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM savings_goals WHERE family_id = @fam_5 AND name = 'Quỹ dự phòng & du lịch Gia đình Phạm Đức');
INSERT INTO family_tasks (family_id, title, description, status, priority, due_at, assigned_to, created_by)
SELECT @fam_5, 'Tổng kết chi tiêu tháng - Gia đình Phạm Đức', 'Rà soát hóa đơn điện nước và tiết kiệm', 'TODO', 'HIGH', DATE_ADD(NOW(), INTERVAL 5 DAY), @u_f, @u_f
WHERE @fam_5 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_tasks WHERE family_id = @fam_5 AND title = 'Tổng kết chi tiêu tháng - Gia đình Phạm Đức');
INSERT INTO family_events (family_id, title, description, start_at, end_at, location, status, created_by)
SELECT @fam_5, 'Bữa cơm sum họp cuối tuần - Gia đình Phạm Đức', 'Gặp gỡ trò chuyện cuối tuần cùng cả nhà', DATE_ADD(NOW(), INTERVAL 7 DAY), DATE_ADD(DATE_ADD(NOW(), INTERVAL 7 DAY), INTERVAL 3 HOUR), 'Tại nhà', 'ACTIVE', @u_f
WHERE @fam_5 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_events WHERE family_id = @fam_5 AND title = 'Bữa cơm sum họp cuối tuần - Gia đình Phạm Đức');
INSERT INTO memories (family_id, created_by, title, content, memory_date, visibility, status)
SELECT @fam_5, @u_f, 'Khoảnh khắc ấm áp - Gia đình Phạm Đức', 'Cả nhà cùng nấu bữa tối, chia sẻ chuyện học tập và kế hoạch năm mới.', DATE_SUB(CURDATE(), INTERVAL 15 DAY), 'FAMILY', 'ACTIVE'
WHERE @fam_5 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM memories WHERE family_id = @fam_5 AND title = 'Khoảnh khắc ấm áp - Gia đình Phạm Đức');
SET @u_f = (SELECT id FROM users WHERE email = 'quang.hoang@hometogether.vn' LIMIT 1);
INSERT INTO finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
SELECT @fam_6, @cat_inc, 'INCOME', 'Thu nhập tháng hiện tại - Gia đình Hoàng Quang', 'Lương và thưởng tháng', 47000000.00, DATE_SUB(CURDATE(), INTERVAL 4 DAY), 'ACTIVE', @u_f
WHERE @fam_6 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM finance_transactions WHERE family_id = @fam_6 AND title = 'Thu nhập tháng hiện tại - Gia đình Hoàng Quang');
INSERT INTO finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
SELECT @fam_6, @cat_exp1, 'EXPENSE', 'Chi tiêu sinh hoạt tháng - Gia đình Hoàng Quang', 'Thực phẩm, điện nước và học tập', 18100000.00, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'ACTIVE', @u_f
WHERE @fam_6 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM finance_transactions WHERE family_id = @fam_6 AND title = 'Chi tiêu sinh hoạt tháng - Gia đình Hoàng Quang');
INSERT INTO savings_goals (family_id, name, target_amount, current_amount, target_date, status, created_by)
SELECT @fam_6, 'Quỹ dự phòng & du lịch Gia đình Hoàng Quang', 80000000.00, 36000000.00, DATE_ADD(CURDATE(), INTERVAL 180 DAY), 'ACTIVE', @u_f
WHERE @fam_6 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM savings_goals WHERE family_id = @fam_6 AND name = 'Quỹ dự phòng & du lịch Gia đình Hoàng Quang');
INSERT INTO family_tasks (family_id, title, description, status, priority, due_at, assigned_to, created_by)
SELECT @fam_6, 'Tổng kết chi tiêu tháng - Gia đình Hoàng Quang', 'Rà soát hóa đơn điện nước và tiết kiệm', 'TODO', 'HIGH', DATE_ADD(NOW(), INTERVAL 6 DAY), @u_f, @u_f
WHERE @fam_6 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_tasks WHERE family_id = @fam_6 AND title = 'Tổng kết chi tiêu tháng - Gia đình Hoàng Quang');
INSERT INTO family_events (family_id, title, description, start_at, end_at, location, status, created_by)
SELECT @fam_6, 'Bữa cơm sum họp cuối tuần - Gia đình Hoàng Quang', 'Gặp gỡ trò chuyện cuối tuần cùng cả nhà', DATE_ADD(NOW(), INTERVAL 8 DAY), DATE_ADD(DATE_ADD(NOW(), INTERVAL 8 DAY), INTERVAL 3 HOUR), 'Tại nhà', 'ACTIVE', @u_f
WHERE @fam_6 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_events WHERE family_id = @fam_6 AND title = 'Bữa cơm sum họp cuối tuần - Gia đình Hoàng Quang');
INSERT INTO memories (family_id, created_by, title, content, memory_date, visibility, status)
SELECT @fam_6, @u_f, 'Khoảnh khắc ấm áp - Gia đình Hoàng Quang', 'Cả nhà cùng nấu bữa tối, chia sẻ chuyện học tập và kế hoạch năm mới.', DATE_SUB(CURDATE(), INTERVAL 18 DAY), 'FAMILY', 'ACTIVE'
WHERE @fam_6 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM memories WHERE family_id = @fam_6 AND title = 'Khoảnh khắc ấm áp - Gia đình Hoàng Quang');
SET @u_f = (SELECT id FROM users WHERE email = 'son.dang@hometogether.vn' LIMIT 1);
INSERT INTO finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
SELECT @fam_7, @cat_inc, 'INCOME', 'Thu nhập tháng hiện tại - Gia đình Đặng Sơn', 'Lương và thưởng tháng', 49500000.00, DATE_SUB(CURDATE(), INTERVAL 4 DAY), 'ACTIVE', @u_f
WHERE @fam_7 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM finance_transactions WHERE family_id = @fam_7 AND title = 'Thu nhập tháng hiện tại - Gia đình Đặng Sơn');
INSERT INTO finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
SELECT @fam_7, @cat_exp1, 'EXPENSE', 'Chi tiêu sinh hoạt tháng - Gia đình Đặng Sơn', 'Thực phẩm, điện nước và học tập', 19200000.00, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'ACTIVE', @u_f
WHERE @fam_7 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM finance_transactions WHERE family_id = @fam_7 AND title = 'Chi tiêu sinh hoạt tháng - Gia đình Đặng Sơn');
INSERT INTO savings_goals (family_id, name, target_amount, current_amount, target_date, status, created_by)
SELECT @fam_7, 'Quỹ dự phòng & du lịch Gia đình Đặng Sơn', 85000000.00, 39000000.00, DATE_ADD(CURDATE(), INTERVAL 180 DAY), 'ACTIVE', @u_f
WHERE @fam_7 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM savings_goals WHERE family_id = @fam_7 AND name = 'Quỹ dự phòng & du lịch Gia đình Đặng Sơn');
INSERT INTO family_tasks (family_id, title, description, status, priority, due_at, assigned_to, created_by)
SELECT @fam_7, 'Tổng kết chi tiêu tháng - Gia đình Đặng Sơn', 'Rà soát hóa đơn điện nước và tiết kiệm', 'TODO', 'HIGH', DATE_ADD(NOW(), INTERVAL 7 DAY), @u_f, @u_f
WHERE @fam_7 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_tasks WHERE family_id = @fam_7 AND title = 'Tổng kết chi tiêu tháng - Gia đình Đặng Sơn');
INSERT INTO family_events (family_id, title, description, start_at, end_at, location, status, created_by)
SELECT @fam_7, 'Bữa cơm sum họp cuối tuần - Gia đình Đặng Sơn', 'Gặp gỡ trò chuyện cuối tuần cùng cả nhà', DATE_ADD(NOW(), INTERVAL 9 DAY), DATE_ADD(DATE_ADD(NOW(), INTERVAL 9 DAY), INTERVAL 3 HOUR), 'Tại nhà', 'ACTIVE', @u_f
WHERE @fam_7 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_events WHERE family_id = @fam_7 AND title = 'Bữa cơm sum họp cuối tuần - Gia đình Đặng Sơn');
INSERT INTO memories (family_id, created_by, title, content, memory_date, visibility, status)
SELECT @fam_7, @u_f, 'Khoảnh khắc ấm áp - Gia đình Đặng Sơn', 'Cả nhà cùng nấu bữa tối, chia sẻ chuyện học tập và kế hoạch năm mới.', DATE_SUB(CURDATE(), INTERVAL 21 DAY), 'FAMILY', 'ACTIVE'
WHERE @fam_7 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM memories WHERE family_id = @fam_7 AND title = 'Khoảnh khắc ấm áp - Gia đình Đặng Sơn');
SET @u_f = (SELECT id FROM users WHERE email = 'hai.bui@hometogether.vn' LIMIT 1);
INSERT INTO finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
SELECT @fam_8, @cat_inc, 'INCOME', 'Thu nhập tháng hiện tại - Gia đình Bùi Hải', 'Lương và thưởng tháng', 52000000.00, DATE_SUB(CURDATE(), INTERVAL 4 DAY), 'ACTIVE', @u_f
WHERE @fam_8 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM finance_transactions WHERE family_id = @fam_8 AND title = 'Thu nhập tháng hiện tại - Gia đình Bùi Hải');
INSERT INTO finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
SELECT @fam_8, @cat_exp1, 'EXPENSE', 'Chi tiêu sinh hoạt tháng - Gia đình Bùi Hải', 'Thực phẩm, điện nước và học tập', 20300000.00, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'ACTIVE', @u_f
WHERE @fam_8 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM finance_transactions WHERE family_id = @fam_8 AND title = 'Chi tiêu sinh hoạt tháng - Gia đình Bùi Hải');
INSERT INTO savings_goals (family_id, name, target_amount, current_amount, target_date, status, created_by)
SELECT @fam_8, 'Quỹ dự phòng & du lịch Gia đình Bùi Hải', 90000000.00, 42000000.00, DATE_ADD(CURDATE(), INTERVAL 180 DAY), 'ACTIVE', @u_f
WHERE @fam_8 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM savings_goals WHERE family_id = @fam_8 AND name = 'Quỹ dự phòng & du lịch Gia đình Bùi Hải');
INSERT INTO family_tasks (family_id, title, description, status, priority, due_at, assigned_to, created_by)
SELECT @fam_8, 'Tổng kết chi tiêu tháng - Gia đình Bùi Hải', 'Rà soát hóa đơn điện nước và tiết kiệm', 'TODO', 'HIGH', DATE_ADD(NOW(), INTERVAL 8 DAY), @u_f, @u_f
WHERE @fam_8 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_tasks WHERE family_id = @fam_8 AND title = 'Tổng kết chi tiêu tháng - Gia đình Bùi Hải');
INSERT INTO family_events (family_id, title, description, start_at, end_at, location, status, created_by)
SELECT @fam_8, 'Bữa cơm sum họp cuối tuần - Gia đình Bùi Hải', 'Gặp gỡ trò chuyện cuối tuần cùng cả nhà', DATE_ADD(NOW(), INTERVAL 10 DAY), DATE_ADD(DATE_ADD(NOW(), INTERVAL 10 DAY), INTERVAL 3 HOUR), 'Tại nhà', 'ACTIVE', @u_f
WHERE @fam_8 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family_events WHERE family_id = @fam_8 AND title = 'Bữa cơm sum họp cuối tuần - Gia đình Bùi Hải');
INSERT INTO memories (family_id, created_by, title, content, memory_date, visibility, status)
SELECT @fam_8, @u_f, 'Khoảnh khắc ấm áp - Gia đình Bùi Hải', 'Cả nhà cùng nấu bữa tối, chia sẻ chuyện học tập và kế hoạch năm mới.', DATE_SUB(CURDATE(), INTERVAL 24 DAY), 'FAMILY', 'ACTIVE'
WHERE @fam_8 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM memories WHERE family_id = @fam_8 AND title = 'Khoảnh khắc ấm áp - Gia đình Bùi Hải');

-- Final sync: ensure Family ADMIN = Default Representative everywhere
UPDATE families f JOIN family_members fm ON fm.family_id = f.id AND fm.status = 'ACTIVE' AND fm.is_admin = 1 SET f.default_representative_user_id = fm.user_id WHERE f.deleted_at IS NULL;
UPDATE genealogy_families gf JOIN families f ON f.id = gf.family_id SET gf.representative_user_id = f.default_representative_user_id WHERE gf.status = 'ACTIVE' AND f.default_representative_user_id IS NOT NULL;
