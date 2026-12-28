-- Rich user sample data for HomeTogether UAT testing
-- STRICTLY DOES NOT TOUCH the 3 System Admin accounts (admin@hometogether.vn, luyen28042006@gmail.com, lianfoxrei@gmail.com)

set @u_minh = (select id from users where email = 'minh.nguyen@hometogether.vn' limit 1);
set @u_lan  = (select id from users where email = 'lan.tran@hometogether.vn' limit 1);
set @u_an   = (select id from users where email = 'an.nguyen@hometogether.vn' limit 1);
set @u_hung = (select id from users where email = 'hung.nguyen@hometogether.vn' limit 1);

set @fam_minh = (select id from families where name like '%Nguyễn Minh%' and deleted_at is null order by id asc limit 1);

-- Ensure realistic family titles on Gia đình Nguyễn Minh
update family_members set family_title = 'FATHER' where family_id = @fam_minh and user_id = @u_minh;
update family_members set family_title = 'MOTHER' where family_id = @fam_minh and user_id = @u_lan;
update family_members set family_title = 'BIOLOGICAL_CHILD' where family_id = @fam_minh and user_id = @u_an;

-- Pick existing expense & income category IDs
set @cat_inc = (select id from finance_categories where type = 'INCOME' and is_active = 1 order by id asc limit 1);
set @cat_exp1 = (select id from finance_categories where type = 'EXPENSE' and is_active = 1 order by id asc limit 1);
set @cat_exp2 = (select id from finance_categories where type = 'EXPENSE' and is_active = 1 order by id asc limit 1 offset 1);
set @cat_exp3 = (select id from finance_categories where type = 'EXPENSE' and is_active = 1 order by id asc limit 1 offset 2);
set @cat_exp4 = (select id from finance_categories where type = 'EXPENSE' and is_active = 1 order by id asc limit 1 offset 3);
set @cat_exp2 = coalesce(@cat_exp2, @cat_exp1);
set @cat_exp3 = coalesce(@cat_exp3, @cat_exp1);
set @cat_exp4 = coalesce(@cat_exp4, @cat_exp1);

-- 1. Rich Multi-Month Finance Transactions (for charts, search, filters & pagination)
insert into finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
select @fam_minh, @cat_inc, 'INCOME', 'Lương tháng 12 - Minh', 'Thu nhập chính tháng 12', 28500000.00, date_sub(curdate(), interval 2 day), 'ACTIVE', @u_minh
where @fam_minh is not null and @cat_inc is not null and not exists (select 1 from finance_transactions where family_id = @fam_minh and title = 'Lương tháng 12 - Minh');

insert into finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
select @fam_minh, @cat_inc, 'INCOME', 'Lương tháng 12 - Lan', 'Thu nhập chính tháng 12', 21000000.00, date_sub(curdate(), interval 3 day), 'ACTIVE', @u_lan
where @fam_minh is not null and @cat_inc is not null and not exists (select 1 from finance_transactions where family_id = @fam_minh and title = 'Lương tháng 12 - Lan');

insert into finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
select @fam_minh, @cat_inc, 'INCOME', 'Thưởng cuối năm dự án', 'Thưởng hoàn thành dự án Q4', 12000000.00, date_sub(curdate(), interval 10 day), 'ACTIVE', @u_minh
where @fam_minh is not null and @cat_inc is not null and not exists (select 1 from finance_transactions where family_id = @fam_minh and title = 'Thưởng cuối năm dự án');

insert into finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
select @fam_minh, @cat_exp1, 'EXPENSE', 'Đi siêu thị WinMart cuối tuần', 'Thực phẩm tươi sống, sữa, rau củ cả tuần', 1850000.00, date_sub(curdate(), interval 1 day), 'ACTIVE', @u_lan
where @fam_minh is not null and @cat_exp1 is not null and not exists (select 1 from finance_transactions where family_id = @fam_minh and title = 'Đi siêu thị WinMart cuối tuần');

insert into finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
select @fam_minh, @cat_exp2, 'EXPENSE', 'Tiền điện nước & Internet tháng 12', 'Hóa đơn EVN + VNPT Fiber', 1420000.00, date_sub(curdate(), interval 4 day), 'ACTIVE', @u_minh
where @fam_minh is not null and @cat_exp2 is not null and not exists (select 1 from finance_transactions where family_id = @fam_minh and title = 'Tiền điện nước & Internet tháng 12');

insert into finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
select @fam_minh, @cat_exp3, 'EXPENSE', 'Học phí Tiếng Anh bé An', 'Khóa IELTS Junior kỳ mùa đông', 4500000.00, date_sub(curdate(), interval 6 day), 'ACTIVE', @u_lan
where @fam_minh is not null and @cat_exp3 is not null and not exists (select 1 from finance_transactions where family_id = @fam_minh and title = 'Học phí Tiếng Anh bé An');

insert into finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
select @fam_minh, @cat_exp4, 'EXPENSE', 'Khám sức khỏe định kỳ cả nhà', 'Gói khám tổng quát cuối năm', 3200000.00, date_sub(curdate(), interval 8 day), 'ACTIVE', @u_minh
where @fam_minh is not null and @cat_exp4 is not null and not exists (select 1 from finance_transactions where family_id = @fam_minh and title = 'Khám sức khỏe định kỳ cả nhà');

insert into finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
select @fam_minh, @cat_exp1, 'EXPENSE', 'Bữa tối liên hoan Giáng sinh', 'Nhà hàng gia đình cuối năm', 2350000.00, date_sub(curdate(), interval 1 day), 'ACTIVE', @u_minh
where @fam_minh is not null and @cat_exp1 is not null and not exists (select 1 from finance_transactions where family_id = @fam_minh and title = 'Bữa tối liên hoan Giáng sinh');

insert into finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
select @fam_minh, @cat_inc, 'INCOME', 'Lương tháng 11 - Gia đình', 'Tổng lương tháng 11', 47500000.00, date_sub(curdate(), interval 35 day), 'ACTIVE', @u_minh
where @fam_minh is not null and @cat_inc is not null and not exists (select 1 from finance_transactions where family_id = @fam_minh and title = 'Lương tháng 11 - Gia đình');

insert into finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
select @fam_minh, @cat_exp1, 'EXPENSE', 'Chi tiêu sinh hoạt tháng 11', 'Ăn uống & mua sắm thiết yếu', 14800000.00, date_sub(curdate(), interval 32 day), 'ACTIVE', @u_lan
where @fam_minh is not null and @cat_exp1 is not null and not exists (select 1 from finance_transactions where family_id = @fam_minh and title = 'Chi tiêu sinh hoạt tháng 11');

insert into finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
select @fam_minh, @cat_inc, 'INCOME', 'Lương tháng 10 - Gia đình', 'Tổng lương tháng 10', 46000000.00, date_sub(curdate(), interval 65 day), 'ACTIVE', @u_minh
where @fam_minh is not null and @cat_inc is not null and not exists (select 1 from finance_transactions where family_id = @fam_minh and title = 'Lương tháng 10 - Gia đình');

insert into finance_transactions (family_id, category_id, type, title, description, amount, transaction_date, status, created_by)
select @fam_minh, @cat_exp2, 'EXPENSE', 'Bảo dưỡng xe & sửa chữa nhà tháng 10', 'Thay dầu, kiểm tra điện nước', 8900000.00, date_sub(curdate(), interval 62 day), 'ACTIVE', @u_minh
where @fam_minh is not null and @cat_exp2 is not null and not exists (select 1 from finance_transactions where family_id = @fam_minh and title = 'Bảo dưỡng xe & sửa chữa nhà tháng 10');

-- 2. Rich Family Tasks (TODO, IN_PROGRESS, OVERDUE, COMPLETED, all priorities for pagination & sorting)
insert into family_tasks (family_id, title, description, status, priority, due_at, assigned_to, created_by)
select @fam_minh, 'Đóng tiền học kỳ 2 cho bé An', 'Chuyển khoản trước ngày mùng 5 đầu tháng', 'TODO', 'URGENT', date_add(now(), interval 2 day), @u_lan, @u_minh
where @fam_minh is not null and not exists (select 1 from family_tasks where family_id = @fam_minh and title = 'Đóng tiền học kỳ 2 cho bé An');

insert into family_tasks (family_id, title, description, status, priority, due_at, assigned_to, created_by)
select @fam_minh, 'Kiểm tra & bảo dưỡng điều hòa phòng khách', 'Gọi thợ vệ sinh lưới lọc trước Tết', 'TODO', 'HIGH', date_sub(now(), interval 2 day), @u_minh, @u_lan
where @fam_minh is not null and not exists (select 1 from family_tasks where family_id = @fam_minh and title = 'Kiểm tra & bảo dưỡng điều hòa phòng khách');

insert into family_tasks (family_id, title, description, status, priority, due_at, assigned_to, created_by)
select @fam_minh, 'Đặt vé tàu về quê ăn Tết', 'Đặt 3 vé khứ hồi Hà Nội - Nam Định', 'IN_PROGRESS', 'URGENT', date_add(now(), interval 4 day), @u_minh, @u_minh
where @fam_minh is not null and not exists (select 1 from family_tasks where family_id = @fam_minh and title = 'Đặt vé tàu về quê ăn Tết');

insert into family_tasks (family_id, title, description, status, priority, due_at, assigned_to, created_by)
select @fam_minh, 'Sắp xếp lại tủ sách & góc học tập bé An', 'Phân loại sách cũ để quyên góp', 'TODO', 'MEDIUM', date_add(now(), interval 6 day), @u_an, @u_lan
where @fam_minh is not null and not exists (select 1 from family_tasks where family_id = @fam_minh and title = 'Sắp xếp lại tủ sách & góc học tập bé An');

insert into family_tasks (family_id, title, description, status, priority, due_at, assigned_to, created_by)
select @fam_minh, 'Mua quà biếu Tết ông bà nội ngoại', 'Trà sen, bánh mứt truyền thống và giỏ trái cây', 'TODO', 'HIGH', date_add(now(), interval 10 day), @u_lan, @u_lan
where @fam_minh is not null and not exists (select 1 from family_tasks where family_id = @fam_minh and title = 'Mua quà biếu Tết ông bà nội ngoại');

insert into family_tasks (family_id, title, description, status, priority, due_at, assigned_to, created_by)
select @fam_minh, 'Thanh toán hóa đơn điện nước định kỳ', 'Kiểm tra chỉ số công tơ tháng này', 'COMPLETED', 'MEDIUM', date_sub(now(), interval 5 day), @u_minh, @u_minh
where @fam_minh is not null and not exists (select 1 from family_tasks where family_id = @fam_minh and title = 'Thanh toán hóa đơn điện nước định kỳ');

insert into family_tasks (family_id, title, description, status, priority, due_at, assigned_to, created_by)
select @fam_minh, 'Scan ảnh gia đình cũ lưu lên Ký ức', 'Số hóa album ảnh năm 2018-2022', 'IN_PROGRESS', 'LOW', date_add(now(), interval 14 day), @u_minh, @u_lan
where @fam_minh is not null and not exists (select 1 from family_tasks where family_id = @fam_minh and title = 'Scan ảnh gia đình cũ lưu lên Ký ức');

insert into family_tasks (family_id, title, description, status, priority, due_at, assigned_to, created_by)
select @fam_minh, 'Đưa bé An đi tiêm nhắc lại vắc-xin cúm', 'Phòng khám VNVC gần nhà', 'TODO', 'HIGH', date_sub(now(), interval 1 day), @u_lan, @u_minh
where @fam_minh is not null and not exists (select 1 from family_tasks where family_id = @fam_minh and title = 'Đưa bé An đi tiêm nhắc lại vắc-xin cúm');

-- 3. Rich Family Calendar Events
insert into family_events (family_id, title, description, start_at, end_at, location, status, created_by)
select @fam_minh, 'Tiệc tất niên đại gia đình', 'Sum họp ăn tất niên cuối năm cùng ông bà và các bác', date_add(now(), interval 3 day), date_add(date_add(now(), interval 3 day), interval 3 hour), 'Nhà ông bà nội, Nam Định', 'ACTIVE', @u_minh
where @fam_minh is not null and not exists (select 1 from family_events where family_id = @fam_minh and title = 'Tiệc tất niên đại gia đình');

insert into family_events (family_id, title, description, start_at, end_at, location, status, created_by)
select @fam_minh, 'Họp phụ huynh cuối kỳ I - Bé An', 'Gặp cô giáo chủ nhiệm lớp 8A', date_add(now(), interval 5 day), date_add(date_add(now(), interval 5 day), interval 2 hour), 'Trường THCS Chu Văn An', 'ACTIVE', @u_lan
where @fam_minh is not null and not exists (select 1 from family_events where family_id = @fam_minh and title = 'Họp phụ huynh cuối kỳ I - Bé An');

insert into family_events (family_id, title, description, start_at, end_at, location, status, created_by)
select @fam_minh, 'Chuyến dã ngoại đầu năm Ba Vì', 'Cắm trại nhẹ nhàng cuối tuần cả nhà', date_add(now(), interval 11 day), date_add(date_add(now(), interval 11 day), interval 8 hour), 'Vườn Quốc gia Ba Vì', 'ACTIVE', @u_minh
where @fam_minh is not null and not exists (select 1 from family_events where family_id = @fam_minh and title = 'Chuyến dã ngoại đầu năm Ba Vì');

-- 4. Rich Family Memories
insert into memories (family_id, created_by, title, content, memory_date, visibility, status)
select @fam_minh, @u_minh, 'Đêm Giáng sinh ấm áp bên cây thông', 'Cả nhà cùng trang trí cây thông, nướng gà và trao quà nhỏ cho bé An.', date_sub(curdate(), interval 1 day), 'FAMILY', 'ACTIVE'
where @fam_minh is not null and not exists (select 1 from memories where family_id = @fam_minh and title = 'Đêm Giáng sinh ấm áp bên cây thông');

insert into memories (family_id, created_by, title, content, memory_date, visibility, status)
select @fam_minh, @u_lan, 'Chuyến đi Đà Lạt mùa hoa dã quỳ', 'Những buổi sáng se lạnh uống sữa đậu nành nóng và chụp ảnh đồi chè Cầu Đất.', date_sub(curdate(), interval 40 day), 'FAMILY', 'ACTIVE'
where @fam_minh is not null and not exists (select 1 from memories where family_id = @fam_minh and title = 'Chuyến đi Đà Lạt mùa hoa dã quỳ');

insert into memories (family_id, created_by, title, content, memory_date, visibility, status)
select @fam_minh, @u_minh, 'Ghi chú kế hoạch tài chính năm mới', 'Mục tiêu tiết kiệm quỹ học đại học cho bé An và quỹ du lịch Nhật Bản.', curdate(), 'PRIVATE', 'ACTIVE'
where @fam_minh is not null and not exists (select 1 from memories where family_id = @fam_minh and title = 'Ghi chú kế hoạch tài chính năm mới');
