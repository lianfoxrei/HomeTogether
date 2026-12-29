-- migration 015: system admin hierarchy (SUPER_ADMIN / SUB_ADMIN / USER)
-- NOTE: Real SUPER_ADMIN accounts are NEVER hardcoded in SQL migrations.
-- Configure SUPER_ADMIN_EMAILS and SUPER_ADMIN_INITIAL_PASSWORD in .env / server secrets
-- so SuperAdminBootstrapSeeder provisions them securely without exposing credentials in Git.

alter table users
    add column system_role varchar(20) not null default 'USER' after is_system_admin;
