-- migration 015: system admin hierarchy (1 SUPER_ADMIN + SUB_ADMIN peers) and seed 3 admin accounts (password: 12345678)

alter table users
    add column system_role varchar(20) not null default 'USER' after is_system_admin;

-- reset all existing users to regular USER first so only the 3 specified admin accounts hold admin privileges
update users
set is_system_admin = 0,
    system_role = 'USER';

-- 1. Primary Admin (SUPER_ADMIN): admin@hometogether.vn / 12345678
insert into users (email, username, password_hash, full_name, status, is_system_admin, system_role, email_verified_at)
values (
    'admin@hometogether.vn',
    'superadmin',
    '$2a$12$P4lGXXcORDXTbcOJzZX1cukuRs61f.UQ.MqNraOq/Illn0bqTHY8W',
    'Quản trị viên Chính',
    'ACTIVE',
    1,
    'SUPER_ADMIN',
    current_timestamp(3)
)
on duplicate key update
    password_hash = '$2a$12$P4lGXXcORDXTbcOJzZX1cukuRs61f.UQ.MqNraOq/Illn0bqTHY8W',
    status = 'ACTIVE',
    is_system_admin = 1,
    system_role = 'SUPER_ADMIN',
    email_verified_at = coalesce(email_verified_at, current_timestamp(3)),
    deleted_at = null;

-- 2. Sub-Admin 1 (SUB_ADMIN): luyen28042006@gmail.com / 12345678
insert into users (email, username, password_hash, full_name, status, is_system_admin, system_role, email_verified_at)
values (
    'luyen28042006@gmail.com',
    'admin_luyen',
    '$2a$12$P4lGXXcORDXTbcOJzZX1cukuRs61f.UQ.MqNraOq/Illn0bqTHY8W',
    'Đặng Văn Luyện',
    'ACTIVE',
    1,
    'SUB_ADMIN',
    current_timestamp(3)
)
on duplicate key update
    password_hash = '$2a$12$P4lGXXcORDXTbcOJzZX1cukuRs61f.UQ.MqNraOq/Illn0bqTHY8W',
    status = 'ACTIVE',
    is_system_admin = 1,
    system_role = 'SUB_ADMIN',
    email_verified_at = coalesce(email_verified_at, current_timestamp(3)),
    deleted_at = null;

-- 3. Sub-Admin 2 (SUB_ADMIN): lianfoxrei@gmail.com / 12345678
insert into users (email, username, password_hash, full_name, status, is_system_admin, system_role, email_verified_at)
values (
    'lianfoxrei@gmail.com',
    'admin_lian',
    '$2a$12$P4lGXXcORDXTbcOJzZX1cukuRs61f.UQ.MqNraOq/Illn0bqTHY8W',
    'Lian Foxrei',
    'ACTIVE',
    1,
    'SUB_ADMIN',
    current_timestamp(3)
)
on duplicate key update
    password_hash = '$2a$12$P4lGXXcORDXTbcOJzZX1cukuRs61f.UQ.MqNraOq/Illn0bqTHY8W',
    status = 'ACTIVE',
    is_system_admin = 1,
    system_role = 'SUB_ADMIN',
    email_verified_at = coalesce(email_verified_at, current_timestamp(3)),
    deleted_at = null;
