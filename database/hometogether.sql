create database if not exists hometogether_db
    character set utf8mb4
    collate utf8mb4_0900_ai_ci;

use hometogether_db;

-- =========================================================
-- 1. ACCOUNTS
-- =========================================================

create table users (
    id bigint unsigned not null auto_increment,
    email varchar(255) not null,
    password_hash varchar(255) null,
    full_name varchar(150) not null,
    avatar_url varchar(500) null,
    phone varchar(20) null,
    date_of_birth date null,
    gender varchar(20) null,
    status varchar(30) not null default 'ACTIVE',
    failed_login_attempts int unsigned not null default 0,
    locked_until datetime(3) null,
    email_verified_at datetime(3) null,
    last_login_at datetime(3) null,
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    deleted_at datetime(3) null,
    primary key (id),
    unique key uk_users_email (email),
    key idx_users_status (status),
    key idx_users_date_of_birth (date_of_birth),
    constraint chk_users_status check (status in ('ACTIVE', 'LOCKED', 'DELETED'))
) engine=InnoDB;

create table auth_identities (
    id bigint unsigned not null auto_increment,
    user_id bigint unsigned not null,
    provider varchar(30) not null,
    provider_subject varchar(255) not null,
    provider_email varchar(255) null,
    email_verified boolean not null default false,
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    primary key (id),
    unique key uk_auth_identity_provider_subject (provider, provider_subject),
    unique key uk_auth_identity_user_provider (user_id, provider),
    key idx_auth_identities_user (user_id),
    constraint fk_auth_identities_user foreign key (user_id) references users(id),
    constraint chk_auth_identities_provider check (provider in ('GOOGLE'))
) engine=InnoDB;

create table password_reset_tokens (
    id bigint unsigned not null auto_increment,
    user_id bigint unsigned not null,
    token_hash varchar(255) not null,
    expires_at datetime(3) not null,
    used_at datetime(3) null,
    created_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    unique key uk_password_reset_token_hash (token_hash),
    key idx_password_reset_user_expiry (user_id, expires_at),
    constraint fk_password_reset_user foreign key (user_id) references users(id)
) engine=InnoDB;

create table email_verification_tokens (
    id bigint unsigned not null auto_increment,
    user_id bigint unsigned not null,
    token_hash varchar(255) not null,
    verification_type varchar(20) not null default 'OTP',
    failed_attempts int unsigned not null default 0,
    expires_at datetime(3) not null,
    used_at datetime(3) null,
    created_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    unique key uk_email_verification_token_hash (token_hash),
    key idx_email_verification_user_expiry (user_id, expires_at),
    constraint fk_email_verification_user foreign key (user_id) references users(id),
    constraint chk_email_verification_type check (verification_type in ('OTP', 'LINK'))
) engine=InnoDB;

create table user_sessions (
    id bigint unsigned not null auto_increment,
    user_id bigint unsigned not null,
    token_family_id char(36) not null,
    refresh_token_hash varchar(255) not null,
    previous_refresh_token_hash varchar(255) null,
    device_id varchar(100) null,
    device_type varchar(30) null,
    device_name varchar(150) null,
    operating_system varchar(100) null,
    os_version varchar(50) null,
    browser varchar(100) null,
    browser_version varchar(50) null,
    user_agent varchar(1000) null,
    ip_address varchar(45) null,
    location_country varchar(100) null,
    location_region varchar(120) null,
    location_city varchar(120) null,
    location_latitude decimal(10,7) null,
    location_longitude decimal(10,7) null,
    location_source varchar(20) null,
    location_resolved_at datetime(3) null,
    location_consent_at datetime(3) null,
    last_seen_at datetime(3) null,
    expires_at datetime(3) not null,
    logged_out_at datetime(3) null,
    revoked_at datetime(3) null,
    revoked_reason varchar(50) null,
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    primary key (id),
    unique key uk_user_sessions_refresh_hash (refresh_token_hash),
    key idx_user_sessions_family (token_family_id),
    key idx_user_sessions_prev_refresh_hash (previous_refresh_token_hash),
    key idx_user_sessions_user_revoked_expiry (user_id, revoked_at, expires_at),
    key idx_user_sessions_user_last_seen (user_id, last_seen_at),
    constraint fk_user_sessions_user foreign key (user_id) references users(id),
    constraint chk_user_sessions_device_type check (device_type is null or device_type in ('DESKTOP', 'LAPTOP', 'MOBILE', 'TABLET', 'OTHER', 'UNKNOWN')),
    constraint chk_user_sessions_location_source check (location_source is null or location_source in ('IP_GEOLOCATION', 'GPS', 'UNKNOWN')),
    constraint chk_user_sessions_revoked_reason check (revoked_reason is null or revoked_reason in ('LOGOUT', 'LOGOUT_ALL', 'REMOTE_REVOKE', 'PASSWORD_CHANGE', 'PASSWORD_RESET', 'TOKEN_REUSE_DETECTED', 'ADMIN_REVOKE'))
) engine=InnoDB;

create table login_history (
    id bigint unsigned not null auto_increment,
    user_id bigint unsigned null,
    session_id bigint unsigned null,
    login_method varchar(20) not null,
    outcome varchar(20) not null default 'SUCCESS',
    failure_reason varchar(100) null,
    device_id varchar(100) null,
    device_type varchar(30) null,
    device_name varchar(150) null,
    operating_system varchar(100) null,
    os_version varchar(50) null,
    browser varchar(100) null,
    browser_version varchar(50) null,
    user_agent varchar(1000) null,
    ip_address varchar(45) null,
    location_country varchar(100) null,
    location_region varchar(120) null,
    location_city varchar(120) null,
    location_latitude decimal(10,7) null,
    location_longitude decimal(10,7) null,
    location_source varchar(20) null,
    location_resolved_at datetime(3) null,
    is_suspicious boolean not null default false,
    suspicious_reason varchar(100) null,
    occurred_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    key idx_login_history_user_time (user_id, occurred_at),
    key idx_login_history_session (session_id),
    key idx_login_history_ip_time (ip_address, occurred_at),
    key idx_login_history_outcome_time (outcome, occurred_at),
    constraint fk_login_history_user foreign key (user_id) references users(id),
    constraint fk_login_history_session foreign key (session_id) references user_sessions(id),
    constraint chk_login_history_method check (login_method in ('PASSWORD', 'GOOGLE')),
    constraint chk_login_history_outcome check (outcome in ('SUCCESS', 'FAILED', 'BLOCKED')),
    constraint chk_login_history_device_type check (device_type is null or device_type in ('DESKTOP', 'LAPTOP', 'MOBILE', 'TABLET', 'OTHER', 'UNKNOWN')),
    constraint chk_login_history_location_source check (location_source is null or location_source in ('IP_GEOLOCATION', 'GPS', 'UNKNOWN'))
) engine=InnoDB;

-- =========================================================
-- 2. FAMILY
-- =========================================================

create table families (
    id bigint unsigned not null auto_increment,
    name varchar(150) not null,
    description text null,
    avatar_url varchar(500) null,
    created_by bigint unsigned not null,
    status varchar(30) not null default 'ACTIVE',
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    deleted_at datetime(3) null,
    primary key (id),
    key idx_families_created_by (created_by),
    key idx_families_status (status),
    constraint fk_families_created_by foreign key (created_by) references users(id),
    constraint chk_families_status check (status in ('ACTIVE', 'DISBANDED'))
) engine=InnoDB;

create table family_members (
    id bigint unsigned not null auto_increment,
    family_id bigint unsigned not null,
    user_id bigint unsigned not null,
    role varchar(20) not null,
    status varchar(20) not null default 'ACTIVE',
    joined_at datetime(3) null,
    left_at datetime(3) null,
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    primary key (id),
    unique key uk_family_member (family_id, user_id),
    key idx_family_members_user_status (user_id, status),
    key idx_family_members_family_role_status (family_id, role, status),
    constraint fk_family_members_family foreign key (family_id) references families(id),
    constraint fk_family_members_user foreign key (user_id) references users(id),
    constraint chk_family_members_role check (role in ('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')),
    constraint chk_family_members_status check (status in ('ACTIVE', 'LEFT', 'REMOVED'))
) engine=InnoDB;

create table family_invitations (
    id bigint unsigned not null auto_increment,
    family_id bigint unsigned not null,
    invited_by bigint unsigned not null,
    invited_email varchar(255) not null,
    invited_user_id bigint unsigned null,
    token_hash varchar(255) not null,
    status varchar(20) not null default 'PENDING',
    expires_at datetime(3) not null,
    responded_at datetime(3) null,
    created_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    unique key uk_family_invitation_token (token_hash),
    key idx_family_invitation_status (family_id, status, expires_at),
    key idx_family_invitation_email (invited_email, status),
    constraint fk_family_invitation_family foreign key (family_id) references families(id),
    constraint fk_family_invitation_inviter foreign key (invited_by) references users(id),
    constraint fk_family_invitation_invited_user foreign key (invited_user_id) references users(id),
    constraint chk_family_invitation_status check (status in ('PENDING', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'REVOKED'))
) engine=InnoDB;

create table family_role_histories (
    id bigint unsigned not null auto_increment,
    family_id bigint unsigned not null,
    user_id bigint unsigned not null,
    old_role varchar(20) null,
    new_role varchar(20) not null,
    changed_by bigint unsigned not null,
    reason text null,
    created_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    key idx_family_role_history (family_id, user_id, created_at),
    constraint fk_family_role_history_family foreign key (family_id) references families(id),
    constraint fk_family_role_history_user foreign key (user_id) references users(id),
    constraint fk_family_role_history_actor foreign key (changed_by) references users(id)
) engine=InnoDB;

create table family_settings (
    id bigint unsigned not null auto_increment,
    family_id bigint unsigned not null,
    timezone varchar(100) not null default 'Asia/Ho_Chi_Minh',
    currency varchar(10) not null default 'VND',
    allow_member_invite boolean not null default false,
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    primary key (id),
    unique key uk_family_settings_family (family_id),
    constraint fk_family_settings_family foreign key (family_id) references families(id)
) engine=InnoDB;

-- =========================================================
-- 3. FINANCE
-- =========================================================

create table finance_categories (
    id bigint unsigned not null auto_increment,
    family_id bigint unsigned null,
    name varchar(100) not null,
    type varchar(20) not null,
    source varchar(20) not null,
    icon varchar(100) null,
    is_active boolean not null default true,
    created_by bigint unsigned null,
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    primary key (id),
    key idx_finance_categories_family_type (family_id, type, is_active),
    constraint fk_finance_categories_family foreign key (family_id) references families(id),
    constraint fk_finance_categories_creator foreign key (created_by) references users(id),
    constraint chk_finance_category_type check (type in ('INCOME', 'EXPENSE')),
    constraint chk_finance_category_source check (source in ('SYSTEM', 'CUSTOM')),
    constraint chk_finance_category_scope check (
        (source = 'SYSTEM' and family_id is null) or
        (source = 'CUSTOM' and family_id is not null)
    )
) engine=InnoDB;

create table finance_transactions (
    id bigint unsigned not null auto_increment,
    family_id bigint unsigned not null,
    category_id bigint unsigned not null,
    created_by bigint unsigned not null,
    type varchar(20) not null,
    amount decimal(15,2) not null,
    title varchar(200) not null,
    description text null,
    transaction_date date not null,
    status varchar(20) not null default 'ACTIVE',
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    deleted_at datetime(3) null,
    primary key (id),
    key idx_transactions_family_date (family_id, transaction_date, status, deleted_at),
    key idx_transactions_family_category_date (family_id, category_id, transaction_date),
    key idx_transactions_creator (created_by, created_at),
    constraint fk_transactions_family foreign key (family_id) references families(id),
    constraint fk_transactions_category foreign key (category_id) references finance_categories(id),
    constraint fk_transactions_creator foreign key (created_by) references users(id),
    constraint chk_transactions_type check (type in ('INCOME', 'EXPENSE')),
    constraint chk_transactions_amount check (amount > 0),
    constraint chk_transactions_status check (status in ('ACTIVE', 'CANCELLED'))
) engine=InnoDB;

create table transaction_contributors (
    id bigint unsigned not null auto_increment,
    transaction_id bigint unsigned not null,
    user_id bigint unsigned not null,
    amount decimal(15,2) not null,
    note varchar(255) null,
    created_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    unique key uk_transaction_contributor (transaction_id, user_id),
    key idx_transaction_contributors_user (user_id),
    constraint fk_transaction_contributors_transaction foreign key (transaction_id) references finance_transactions(id),
    constraint fk_transaction_contributors_user foreign key (user_id) references users(id),
    constraint chk_transaction_contributor_amount check (amount > 0)
) engine=InnoDB;

create table family_budgets (
    id bigint unsigned not null auto_increment,
    family_id bigint unsigned not null,
    category_id bigint unsigned null,
    name varchar(150) not null,
    limit_amount decimal(15,2) not null,
    warning_percent decimal(5,2) not null default 80.00,
    start_date date not null,
    end_date date not null,
    status varchar(20) not null default 'ACTIVE',
    created_by bigint unsigned not null,
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    primary key (id),
    key idx_family_budgets_period (family_id, start_date, end_date, status),
    constraint fk_family_budgets_family foreign key (family_id) references families(id),
    constraint fk_family_budgets_category foreign key (category_id) references finance_categories(id),
    constraint fk_family_budgets_creator foreign key (created_by) references users(id),
    constraint chk_family_budgets_limit check (limit_amount > 0),
    constraint chk_family_budgets_warning check (warning_percent > 0 and warning_percent <= 100),
    constraint chk_family_budgets_dates check (end_date >= start_date),
    constraint chk_family_budgets_status check (status in ('ACTIVE', 'COMPLETED', 'CANCELLED'))
) engine=InnoDB;

create table savings_goals (
    id bigint unsigned not null auto_increment,
    family_id bigint unsigned not null,
    name varchar(150) not null,
    description text null,
    target_amount decimal(15,2) not null,
    current_amount decimal(15,2) not null default 0,
    start_date date null,
    target_date date null,
    status varchar(20) not null default 'ACTIVE',
    created_by bigint unsigned not null,
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    primary key (id),
    key idx_savings_goals_family_status (family_id, status),
    constraint fk_savings_goals_family foreign key (family_id) references families(id),
    constraint fk_savings_goals_creator foreign key (created_by) references users(id),
    constraint chk_savings_goals_amounts check (target_amount > 0 and current_amount >= 0),
    constraint chk_savings_goals_status check (status in ('ACTIVE', 'COMPLETED', 'CANCELLED'))
) engine=InnoDB;

-- =========================================================
-- 4. CALENDAR AND TASKS
-- =========================================================

create table family_events (
    id bigint unsigned not null auto_increment,
    family_id bigint unsigned not null,
    title varchar(200) not null,
    description text null,
    location varchar(255) null,
    start_at datetime(3) not null,
    end_at datetime(3) null,
    all_day boolean not null default false,
    created_by bigint unsigned not null,
    status varchar(20) not null default 'ACTIVE',
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    deleted_at datetime(3) null,
    primary key (id),
    key idx_family_events_calendar (family_id, start_at, status),
    constraint fk_family_events_family foreign key (family_id) references families(id),
    constraint fk_family_events_creator foreign key (created_by) references users(id),
    constraint chk_family_events_status check (status in ('ACTIVE', 'CANCELLED')),
    constraint chk_family_events_dates check (end_at is null or end_at >= start_at)
) engine=InnoDB;

create table event_participants (
    id bigint unsigned not null auto_increment,
    event_id bigint unsigned not null,
    user_id bigint unsigned not null,
    response_status varchar(20) not null default 'PENDING',
    created_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    unique key uk_event_participant (event_id, user_id),
    key idx_event_participants_user (user_id, response_status),
    constraint fk_event_participants_event foreign key (event_id) references family_events(id),
    constraint fk_event_participants_user foreign key (user_id) references users(id),
    constraint chk_event_participant_response check (response_status in ('PENDING', 'ACCEPTED', 'DECLINED'))
) engine=InnoDB;

create table family_tasks (
    id bigint unsigned not null auto_increment,
    family_id bigint unsigned not null,
    title varchar(200) not null,
    description text null,
    assigned_to bigint unsigned null,
    created_by bigint unsigned not null,
    due_at datetime(3) null,
    status varchar(20) not null default 'TODO',
    completed_at datetime(3) null,
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    deleted_at datetime(3) null,
    primary key (id),
    key idx_family_tasks_status_due (family_id, status, due_at),
    key idx_family_tasks_assignee (assigned_to, status),
    constraint fk_family_tasks_family foreign key (family_id) references families(id),
    constraint fk_family_tasks_assignee foreign key (assigned_to) references users(id),
    constraint fk_family_tasks_creator foreign key (created_by) references users(id),
    constraint chk_family_tasks_status check (status in ('TODO', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'))
) engine=InnoDB;

-- =========================================================
-- 5. MEDIA AND MEMORIES
-- =========================================================
create table genealogies (
    id bigint unsigned not null auto_increment,
    name varchar(200) not null,
    description text null,
    created_by bigint unsigned not null,
    owner_user_id bigint unsigned not null,
    status varchar(20) not null default 'ACTIVE',
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    deleted_at datetime(3) null,
    primary key (id),
    key idx_genealogies_owner (owner_user_id, status),
    constraint fk_genealogies_creator foreign key (created_by) references users(id),
    constraint fk_genealogies_owner foreign key (owner_user_id) references users(id),
    constraint chk_genealogies_status check (status in ('ACTIVE', 'DISBANDED'))
) engine=InnoDB;


create table media_files (
    id bigint unsigned not null auto_increment,
    uploaded_by bigint unsigned not null,
    storage_provider varchar(50) not null,
    storage_key varchar(500) not null,
    original_name varchar(255) not null,
    mime_type varchar(100) not null,
    file_size bigint unsigned not null,
    media_type varchar(20) not null,
    created_at datetime(3) not null default current_timestamp(3),
    deleted_at datetime(3) null,
    primary key (id),
    unique key uk_media_storage_key (storage_provider, storage_key),
    key idx_media_uploaded_by (uploaded_by, created_at),
    constraint fk_media_uploaded_by foreign key (uploaded_by) references users(id),
    constraint chk_media_type check (media_type in ('IMAGE', 'VIDEO', 'DOCUMENT'))
) engine=InnoDB;

create table memory_albums (
    id bigint unsigned not null auto_increment,
    family_id bigint unsigned null,
    genealogy_id bigint unsigned null,
    created_by bigint unsigned not null,
    title varchar(200) not null,
    description text null,
    cover_media_id bigint unsigned null,
    visibility varchar(20) not null,
    status varchar(20) not null default 'ACTIVE',
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    deleted_at datetime(3) null,
    primary key (id),
    key idx_memory_albums_family (family_id, visibility, status),
    key idx_memory_albums_genealogy (genealogy_id, visibility, status),
    constraint fk_memory_albums_family foreign key (family_id) references families(id),
    constraint fk_memory_albums_genealogy foreign key (genealogy_id) references genealogies(id),
    constraint fk_memory_albums_creator foreign key (created_by) references users(id),
    constraint fk_memory_albums_cover foreign key (cover_media_id) references media_files(id),
    constraint chk_memory_albums_visibility check (visibility in ('PRIVATE', 'FAMILY', 'GENEALOGY', 'CUSTOM')),
    constraint chk_memory_albums_status check (status in ('ACTIVE', 'HIDDEN'))
) engine=InnoDB;

create table memories (
    id bigint unsigned not null auto_increment,
    created_by bigint unsigned not null,
    family_id bigint unsigned null,
    genealogy_id bigint unsigned null,
    album_id bigint unsigned null,
    title varchar(200) not null,
    content longtext null,
    memory_date date null,
    visibility varchar(20) not null,
    status varchar(20) not null default 'ACTIVE',
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    deleted_at datetime(3) null,
    primary key (id),
    key idx_memories_creator (created_by, created_at),
    key idx_memories_family (family_id, visibility, status, memory_date),
    key idx_memories_genealogy (genealogy_id, visibility, status, memory_date),
    constraint fk_memories_creator foreign key (created_by) references users(id),
    constraint fk_memories_family foreign key (family_id) references families(id),
    constraint fk_memories_genealogy foreign key (genealogy_id) references genealogies(id),
    constraint fk_memories_album foreign key (album_id) references memory_albums(id),
    constraint chk_memories_visibility check (visibility in ('PRIVATE', 'FAMILY', 'GENEALOGY', 'CUSTOM')),
    constraint chk_memories_status check (status in ('ACTIVE', 'HIDDEN'))
) engine=InnoDB;

create table album_media (
    id bigint unsigned not null auto_increment,
    album_id bigint unsigned not null,
    media_id bigint unsigned not null,
    uploaded_by bigint unsigned not null,
    caption varchar(500) null,
    sort_order int not null default 0,
    created_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    unique key uk_album_media (album_id, media_id),
    key idx_album_media_order (album_id, sort_order),
    constraint fk_album_media_album foreign key (album_id) references memory_albums(id),
    constraint fk_album_media_media foreign key (media_id) references media_files(id),
    constraint fk_album_media_uploader foreign key (uploaded_by) references users(id)
) engine=InnoDB;

create table memory_custom_viewers (
    id bigint unsigned not null auto_increment,
    memory_id bigint unsigned not null,
    user_id bigint unsigned not null,
    created_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    unique key uk_memory_custom_viewer (memory_id, user_id),
    constraint fk_memory_custom_viewers_memory foreign key (memory_id) references memories(id),
    constraint fk_memory_custom_viewers_user foreign key (user_id) references users(id)
) engine=InnoDB;

create table memory_media (
    id bigint unsigned not null auto_increment,
    memory_id bigint unsigned not null,
    media_id bigint unsigned not null,
    sort_order int not null default 0,
    created_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    unique key uk_memory_media (memory_id, media_id),
    key idx_memory_media_order (memory_id, sort_order),
    constraint fk_memory_media_memory foreign key (memory_id) references memories(id),
    constraint fk_memory_media_media foreign key (media_id) references media_files(id)
) engine=InnoDB;

-- =========================================================
-- 6. GENEALOGY
-- =========================================================

create table genealogy_families (
    id bigint unsigned not null auto_increment,
    genealogy_id bigint unsigned not null,
    family_id bigint unsigned not null,
    representative_user_id bigint unsigned not null,
    linked_by bigint unsigned not null,
    linked_at datetime(3) not null default current_timestamp(3),
    unlinked_at datetime(3) null,
    status varchar(20) not null default 'ACTIVE',
    created_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    unique key uk_genealogy_family_pair (genealogy_id, family_id),
    key idx_genealogy_families_family_status (family_id, status),
    key idx_genealogy_families_genealogy_status (genealogy_id, status),
    constraint fk_genealogy_families_genealogy foreign key (genealogy_id) references genealogies(id),
    constraint fk_genealogy_families_family foreign key (family_id) references families(id),
    constraint fk_genealogy_families_representative foreign key (representative_user_id) references users(id),
    constraint fk_genealogy_families_linked_by foreign key (linked_by) references users(id),
    constraint chk_genealogy_families_status check (status in ('ACTIVE', 'UNLINKED'))
) engine=InnoDB;

create table genealogy_family_members (
    id bigint unsigned not null auto_increment,
    genealogy_family_id bigint unsigned not null,
    user_id bigint unsigned not null,
    role varchar(20) not null,
    status varchar(20) not null default 'ACTIVE',
    assigned_at datetime(3) not null default current_timestamp(3),
    revoked_at datetime(3) null,
    created_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    unique key uk_genealogy_family_member (genealogy_family_id, user_id),
    key idx_genealogy_family_members_user (user_id, status),
    constraint fk_genealogy_family_members_link foreign key (genealogy_family_id) references genealogy_families(id),
    constraint fk_genealogy_family_members_user foreign key (user_id) references users(id),
    constraint chk_genealogy_family_members_role check (role in ('ADMIN', 'EDITOR', 'VIEWER')),
    constraint chk_genealogy_family_members_status check (status in ('ACTIVE', 'REVOKED'))
) engine=InnoDB;

create table genealogy_invitations (
    id bigint unsigned not null auto_increment,
    genealogy_id bigint unsigned not null,
    family_id bigint unsigned not null,
    invited_by bigint unsigned not null,
    invited_representative_id bigint unsigned not null,
    status varchar(20) not null default 'PENDING',
    expires_at datetime(3) not null,
    responded_at datetime(3) null,
    created_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    key idx_genealogy_invitation_pending (genealogy_id, family_id, status, expires_at),
    constraint fk_genealogy_invitations_genealogy foreign key (genealogy_id) references genealogies(id),
    constraint fk_genealogy_invitations_family foreign key (family_id) references families(id),
    constraint fk_genealogy_invitations_inviter foreign key (invited_by) references users(id),
    constraint fk_genealogy_invitations_representative foreign key (invited_representative_id) references users(id),
    constraint chk_genealogy_invitations_status check (status in ('PENDING', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'REVOKED'))
) engine=InnoDB;

create table genealogy_link_requests (
    id bigint unsigned not null auto_increment,
    genealogy_id bigint unsigned not null,
    family_id bigint unsigned not null,
    requested_by bigint unsigned not null,
    reviewed_by bigint unsigned null,
    status varchar(20) not null default 'PENDING',
    review_note text null,
    reviewed_at datetime(3) null,
    created_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    key idx_genealogy_link_requests_status (genealogy_id, status, created_at),
    key idx_genealogy_link_requests_family (family_id, status),
    constraint fk_genealogy_link_requests_genealogy foreign key (genealogy_id) references genealogies(id),
    constraint fk_genealogy_link_requests_family foreign key (family_id) references families(id),
    constraint fk_genealogy_link_requests_requester foreign key (requested_by) references users(id),
    constraint fk_genealogy_link_requests_reviewer foreign key (reviewed_by) references users(id),
    constraint chk_genealogy_link_requests_status check (status in ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'))
) engine=InnoDB;

create table genealogy_persons (
    id bigint unsigned not null auto_increment,
    genealogy_id bigint unsigned not null,
    full_name varchar(200) not null,
    alternate_name varchar(200) null,
    gender varchar(20) null,
    birth_date date null,
    death_date date null,
    birth_place varchar(255) null,
    death_place varchar(255) null,
    biography longtext null,
    avatar_media_id bigint unsigned null,
    is_living boolean not null default true,
    created_by bigint unsigned not null,
    updated_by bigint unsigned null,
    merged_into_person_id bigint unsigned null,
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    deleted_at datetime(3) null,
    primary key (id),
    key idx_genealogy_persons_name (genealogy_id, full_name),
    key idx_genealogy_persons_birth (genealogy_id, birth_date),
    key idx_genealogy_persons_merge (merged_into_person_id),
    constraint fk_genealogy_persons_genealogy foreign key (genealogy_id) references genealogies(id),
    constraint fk_genealogy_persons_avatar foreign key (avatar_media_id) references media_files(id),
    constraint fk_genealogy_persons_creator foreign key (created_by) references users(id),
    constraint fk_genealogy_persons_updater foreign key (updated_by) references users(id),
    constraint fk_genealogy_persons_merged_into foreign key (merged_into_person_id) references genealogy_persons(id),
    constraint chk_genealogy_persons_gender check (gender is null or gender in ('MALE', 'FEMALE', 'OTHER', 'UNKNOWN')),
    constraint chk_genealogy_persons_dates check (death_date is null or birth_date is null or death_date >= birth_date)
) engine=InnoDB;

create table genealogy_relationships (
    id bigint unsigned not null auto_increment,
    genealogy_id bigint unsigned not null,
    person_id bigint unsigned not null,
    related_person_id bigint unsigned not null,
    relationship_type varchar(20) not null,
    parent_type varchar(20) null,
    created_by bigint unsigned not null,
    created_at datetime(3) not null default current_timestamp(3),
    deleted_at datetime(3) null,
    primary key (id),
    unique key uk_genealogy_relationship (genealogy_id, person_id, related_person_id, relationship_type),
    key idx_genealogy_relationship_target (genealogy_id, related_person_id, relationship_type),
    constraint fk_genealogy_relationships_genealogy foreign key (genealogy_id) references genealogies(id),
    constraint fk_genealogy_relationships_person foreign key (person_id) references genealogy_persons(id),
    constraint fk_genealogy_relationships_related foreign key (related_person_id) references genealogy_persons(id),
    constraint fk_genealogy_relationships_creator foreign key (created_by) references users(id),
    constraint chk_genealogy_relationship_type check (relationship_type in ('PARENT', 'SPOUSE')),
    constraint chk_genealogy_relationship_parent_type check (parent_type is null or parent_type in ('BIOLOGICAL', 'ADOPTIVE', 'STEP', 'UNKNOWN')),
    constraint chk_genealogy_relationship_not_self check (person_id <> related_person_id)
) engine=InnoDB;

create table genealogy_notes (
    id bigint unsigned not null auto_increment,
    genealogy_id bigint unsigned not null,
    person_id bigint unsigned null,
    title varchar(200) not null,
    content longtext not null,
    created_by bigint unsigned not null,
    updated_by bigint unsigned null,
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    deleted_at datetime(3) null,
    primary key (id),
    key idx_genealogy_notes_person (genealogy_id, person_id, deleted_at),
    constraint fk_genealogy_notes_genealogy foreign key (genealogy_id) references genealogies(id),
    constraint fk_genealogy_notes_person foreign key (person_id) references genealogy_persons(id),
    constraint fk_genealogy_notes_creator foreign key (created_by) references users(id),
    constraint fk_genealogy_notes_updater foreign key (updated_by) references users(id)
) engine=InnoDB;

create table genealogy_events (
    id bigint unsigned not null auto_increment,
    genealogy_id bigint unsigned not null,
    title varchar(200) not null,
    description text null,
    event_type varchar(50) not null default 'OTHER',
    event_date date null,
    location varchar(255) null,
    created_by bigint unsigned not null,
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    deleted_at datetime(3) null,
    primary key (id),
    key idx_genealogy_events_date (genealogy_id, event_date),
    constraint fk_genealogy_events_genealogy foreign key (genealogy_id) references genealogies(id),
    constraint fk_genealogy_events_creator foreign key (created_by) references users(id)
) engine=InnoDB;

create table genealogy_branches (
    id bigint unsigned not null auto_increment,
    genealogy_id bigint unsigned not null,
    name varchar(200) not null,
    description text null,
    root_person_id bigint unsigned null,
    created_by bigint unsigned not null,
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    deleted_at datetime(3) null,
    primary key (id),
    key idx_genealogy_branches_genealogy (genealogy_id, deleted_at),
    constraint fk_genealogy_branches_genealogy foreign key (genealogy_id) references genealogies(id),
    constraint fk_genealogy_branches_root foreign key (root_person_id) references genealogy_persons(id),
    constraint fk_genealogy_branches_creator foreign key (created_by) references users(id)
) engine=InnoDB;

create table genealogy_branch_persons (
    id bigint unsigned not null auto_increment,
    branch_id bigint unsigned not null,
    person_id bigint unsigned not null,
    created_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    unique key uk_genealogy_branch_person (branch_id, person_id),
    constraint fk_genealogy_branch_persons_branch foreign key (branch_id) references genealogy_branches(id),
    constraint fk_genealogy_branch_persons_person foreign key (person_id) references genealogy_persons(id)
) engine=InnoDB;

create table genealogy_person_merge_histories (
    id bigint unsigned not null auto_increment,
    genealogy_id bigint unsigned not null,
    source_person_id bigint unsigned not null,
    target_person_id bigint unsigned not null,
    merged_by bigint unsigned not null,
    merge_snapshot json not null,
    created_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    key idx_person_merge_history (genealogy_id, created_at),
    constraint fk_person_merge_history_genealogy foreign key (genealogy_id) references genealogies(id),
    constraint fk_person_merge_history_source foreign key (source_person_id) references genealogy_persons(id),
    constraint fk_person_merge_history_target foreign key (target_person_id) references genealogy_persons(id),
    constraint fk_person_merge_history_actor foreign key (merged_by) references users(id)
) engine=InnoDB;

-- =========================================================
-- 7. GENEALOGY GOVERNANCE
-- =========================================================

create table genealogy_votes (
    id bigint unsigned not null auto_increment,
    genealogy_id bigint unsigned not null,
    vote_type varchar(30) not null,
    target_branch_id bigint unsigned null,
    opened_by bigint unsigned not null,
    duration_days int not null,
    starts_at datetime(3) not null,
    ends_at datetime(3) not null,
    status varchar(20) not null default 'OPEN',
    total_families_snapshot int unsigned not null,
    required_participation int unsigned not null,
    yes_count int unsigned not null default 0,
    no_count int unsigned not null default 0,
    result_at datetime(3) null,
    created_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    key idx_genealogy_votes_open (genealogy_id, status, ends_at),
    constraint fk_genealogy_votes_genealogy foreign key (genealogy_id) references genealogies(id),
    constraint fk_genealogy_votes_branch foreign key (target_branch_id) references genealogy_branches(id),
    constraint fk_genealogy_votes_opener foreign key (opened_by) references users(id),
    constraint chk_genealogy_votes_type check (vote_type in ('DELETE_BRANCH', 'DELETE_GENEALOGY')),
    constraint chk_genealogy_votes_duration check (duration_days in (1, 3, 7)),
    constraint chk_genealogy_votes_status check (status in ('OPEN', 'PASSED', 'REJECTED', 'EXPIRED', 'CANCELLED')),
    constraint chk_genealogy_votes_snapshot check (total_families_snapshot >= 1 and required_participation >= 1)
) engine=InnoDB;

create table genealogy_vote_electorates (
    id bigint unsigned not null auto_increment,
    vote_id bigint unsigned not null,
    genealogy_family_id bigint unsigned not null,
    family_id bigint unsigned not null,
    representative_user_id bigint unsigned not null,
    created_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    unique key uk_vote_electorate_family (vote_id, family_id),
    key idx_vote_electorate_representative (representative_user_id),
    constraint fk_vote_electorate_vote foreign key (vote_id) references genealogy_votes(id),
    constraint fk_vote_electorate_genealogy_family foreign key (genealogy_family_id) references genealogy_families(id),
    constraint fk_vote_electorate_family foreign key (family_id) references families(id),
    constraint fk_vote_electorate_representative foreign key (representative_user_id) references users(id)
) engine=InnoDB;

create table genealogy_vote_ballots (
    id bigint unsigned not null auto_increment,
    vote_id bigint unsigned not null,
    family_id bigint unsigned not null,
    representative_user_id bigint unsigned not null,
    choice varchar(10) not null,
    reason text null,
    voted_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    unique key uk_vote_ballot_family (vote_id, family_id),
    key idx_vote_ballots_choice (vote_id, choice),
    constraint fk_vote_ballots_vote foreign key (vote_id) references genealogy_votes(id),
    constraint fk_vote_ballots_family foreign key (family_id) references families(id),
    constraint fk_vote_ballots_representative foreign key (representative_user_id) references users(id),
    constraint chk_vote_ballot_choice check (choice in ('YES', 'NO'))
) engine=InnoDB;

create table genealogy_trash_items (
    id bigint unsigned not null auto_increment,
    genealogy_id bigint unsigned not null,
    entity_type varchar(50) not null,
    entity_id bigint unsigned not null,
    deleted_by bigint unsigned not null,
    delete_reason text null,
    snapshot_data json null,
    deleted_at datetime(3) not null default current_timestamp(3),
    restored_by bigint unsigned null,
    restored_at datetime(3) null,
    permanently_deleted_at datetime(3) null,
    primary key (id),
    key idx_genealogy_trash_scope (genealogy_id, restored_at, permanently_deleted_at, deleted_at),
    key idx_genealogy_trash_entity (entity_type, entity_id),
    constraint fk_genealogy_trash_genealogy foreign key (genealogy_id) references genealogies(id),
    constraint fk_genealogy_trash_deleted_by foreign key (deleted_by) references users(id),
    constraint fk_genealogy_trash_restored_by foreign key (restored_by) references users(id),
    constraint chk_genealogy_trash_type check (entity_type in ('PERSON', 'NOTE', 'BRANCH'))
) engine=InnoDB;

create table genealogy_owner_histories (
    id bigint unsigned not null auto_increment,
    genealogy_id bigint unsigned not null,
    old_owner_id bigint unsigned null,
    new_owner_id bigint unsigned not null,
    transfer_type varchar(30) not null,
    approved_by bigint unsigned null,
    reason text null,
    created_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    key idx_genealogy_owner_history (genealogy_id, created_at),
    constraint fk_genealogy_owner_history_genealogy foreign key (genealogy_id) references genealogies(id),
    constraint fk_genealogy_owner_history_old foreign key (old_owner_id) references users(id),
    constraint fk_genealogy_owner_history_new foreign key (new_owner_id) references users(id),
    constraint fk_genealogy_owner_history_approver foreign key (approved_by) references users(id),
    constraint chk_genealogy_owner_transfer_type check (transfer_type in ('VOLUNTARY', 'SUCCESSION', 'ELECTION'))
) engine=InnoDB;

create table genealogy_succession_requests (
    id bigint unsigned not null auto_increment,
    genealogy_id bigint unsigned not null,
    current_owner_id bigint unsigned null,
    candidate_user_id bigint unsigned not null,
    requested_by bigint unsigned not null,
    reason text not null,
    status varchar(20) not null default 'PENDING',
    created_at datetime(3) not null default current_timestamp(3),
    resolved_at datetime(3) null,
    primary key (id),
    key idx_genealogy_succession_status (genealogy_id, status, created_at),
    constraint fk_genealogy_succession_genealogy foreign key (genealogy_id) references genealogies(id),
    constraint fk_genealogy_succession_current_owner foreign key (current_owner_id) references users(id),
    constraint fk_genealogy_succession_candidate foreign key (candidate_user_id) references users(id),
    constraint fk_genealogy_succession_requester foreign key (requested_by) references users(id),
    constraint chk_genealogy_succession_status check (status in ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'))
) engine=InnoDB;

-- =========================================================
-- 8. NOTIFICATIONS AND AUDIT
-- =========================================================

create table notifications (
    id bigint unsigned not null auto_increment,
    user_id bigint unsigned not null,
    title varchar(200) not null,
    content text not null,
    type varchar(50) not null,
    reference_type varchar(50) null,
    reference_id bigint unsigned null,
    is_read boolean not null default false,
    read_at datetime(3) null,
    created_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    key idx_notifications_user_read_created (user_id, is_read, created_at),
    constraint fk_notifications_user foreign key (user_id) references users(id)
) engine=InnoDB;

create table audit_logs (
    id bigint unsigned not null auto_increment,
    actor_user_id bigint unsigned null,
    scope_type varchar(30) not null,
    scope_id bigint unsigned null,
    action varchar(100) not null,
    entity_type varchar(100) not null,
    entity_id bigint unsigned null,
    before_data json null,
    after_data json null,
    reason text null,
    result varchar(20) not null default 'SUCCESS',
    created_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    key idx_audit_scope_time (scope_type, scope_id, created_at),
    key idx_audit_actor_time (actor_user_id, created_at),
    key idx_audit_entity (entity_type, entity_id),
    constraint fk_audit_actor foreign key (actor_user_id) references users(id),
    constraint chk_audit_scope check (scope_type in ('USER', 'FAMILY', 'GENEALOGY')),
    constraint chk_audit_result check (result in ('SUCCESS', 'FAILED', 'BLOCKED'))
) engine=InnoDB;

-- =========================================================
-- END OF SCHEMA
-- =========================================================


-- ============================================================================
-- Migration 001: 10 Confirmed Product-Policy Decisions (2026-12-17)
-- Source: database/migrations/001_policy_decisions_1_to_10.sql
-- ============================================================================
alter table family_members
    add column is_admin boolean not null default false after role,
    add column active_owner_guard bigint unsigned generated always as (
        case when status = 'ACTIVE' and role = 'OWNER' then family_id else null end
    ) stored,
    add column active_admin_guard bigint unsigned generated always as (
        case when status = 'ACTIVE' and (role = 'ADMIN' or is_admin = true) then family_id else null end
    ) stored,
    add unique key uk_family_single_active_owner (active_owner_guard),
    add unique key uk_family_single_active_admin (active_admin_guard);

alter table families
    add column default_representative_user_id bigint unsigned null after created_by,
    add constraint fk_families_default_representative
        foreign key (default_representative_user_id) references users(id);

create table if not exists genealogy_representative_change_requests (
    id bigint unsigned not null auto_increment,
    genealogy_family_id bigint unsigned not null,
    current_representative_id bigint unsigned not null,
    proposed_representative_id bigint unsigned not null,
    requested_by bigint unsigned not null,
    current_rep_consented_at datetime(3) null,
    proposed_rep_consented_at datetime(3) null,
    status varchar(20) not null default 'PENDING',
    reason text null,
    resolved_at datetime(3) null,
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    primary key (id),
    key idx_rep_change_link_status (genealogy_family_id, status, created_at),
    constraint fk_rep_change_link foreign key (genealogy_family_id) references genealogy_families(id),
    constraint fk_rep_change_current foreign key (current_representative_id) references users(id),
    constraint fk_rep_change_proposed foreign key (proposed_representative_id) references users(id),
    constraint fk_rep_change_requester foreign key (requested_by) references users(id),
    constraint chk_rep_change_distinct check (current_representative_id <> proposed_representative_id),
    constraint chk_rep_change_status check (status in ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'))
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

alter table genealogy_vote_electorates
    add column link_status varchar(20) not null default 'ACTIVE' after representative_user_id,
    add column disconnected_at datetime(3) null after link_status,
    add constraint chk_vote_electorate_link_status check (link_status in ('ACTIVE', 'DISCONNECTED'));

alter table genealogy_votes
    drop check chk_genealogy_votes_type,
    add column closed_early boolean not null default false after status,
    add column close_reason varchar(50) null after closed_early,
    add column auto_finalized boolean not null default true after close_reason,
    add constraint chk_genealogy_votes_type check (vote_type in ('DELETE_BRANCH', 'DELETE_GENEALOGY', 'OWNER_SUCCESSION')),
    add constraint chk_genealogy_votes_close_reason check (
        close_reason is null or close_reason in (
            'DEADLINE',
            'EARLY_IRREVERSIBLE_PASS',
            'EARLY_IRREVERSIBLE_REJECT',
            'EARLY_UNANIMOUS',
            'CANCELLED'
        )
    );

alter table genealogies
    add column inactivity_threshold_days int unsigned not null default 90 after status,
    add column owner_last_active_at datetime(3) null after inactivity_threshold_days,
    add column inactivity_reminder_75_sent_at datetime(3) null after owner_last_active_at,
    add column inactivity_reminder_85_sent_at datetime(3) null after inactivity_reminder_75_sent_at,
    add column inactivity_reminder_90_sent_at datetime(3) null after inactivity_reminder_85_sent_at;

alter table genealogy_succession_requests
    add column trigger_type varchar(30) not null default 'MANUAL' after reason,
    add column vote_id bigint unsigned null after trigger_type,
    add constraint fk_genealogy_succession_vote foreign key (vote_id) references genealogy_votes(id),
    add constraint chk_genealogy_succession_trigger check (trigger_type in ('MANUAL', 'INACTIVITY_AUTO_ADMIN', 'INACTIVITY_VOTE'));

alter table genealogy_trash_items
    add column expires_at datetime(3) null after deleted_at,
    add key idx_genealogy_trash_expires (expires_at);

alter table genealogy_families
    add column relationship_label varchar(100) not null default 'OTHER' after representative_user_id;

alter table genealogy_invitations
    add column relationship_label varchar(100) not null default 'OTHER' after invited_representative_id;

alter table genealogy_link_requests
    add column relationship_label varchar(100) not null default 'OTHER' after requested_by;


-- ============================================================================
-- Migration 002: Username & 3 Invite Methods (2026-12-17)
-- ============================================================================
-- migration: 002_username_and_invite_methods.sql
-- adds unique lowercase username handle (with 30-day change cooldown)
-- and 3-method invite system (email, @username, invite link / qr with owner/admin approval).

-- p11: users.username (never primary key; internal fk stays users.id bigint unsigned)
alter table users
    add column username varchar(30) null after email,
    add column username_changed_at datetime(3) null after username,
    add unique key uk_users_username (username),
    add constraint chk_users_username_lower check (username is null or username = binary lower(username));

-- p12: family invitations support both email and @username
alter table family_invitations
    modify column invited_email varchar(255) null,
    add column invite_method varchar(20) not null default 'EMAIL' after invited_by,
    add key idx_family_invitation_invited_user (invited_user_id, status),
    add constraint chk_family_invitation_method check (invite_method in ('EMAIL', 'USERNAME')),
    add constraint chk_family_invitation_target check (
        (invite_method = 'EMAIL' and invited_email is not null)
        or (invite_method = 'USERNAME' and invited_user_id is not null)
    );

-- p12: family invite links / qr codes (with expiry, max_uses, revocation)
create table if not exists family_invite_links (
    id bigint unsigned not null auto_increment,
    family_id bigint unsigned not null,
    created_by bigint unsigned not null,
    token_hash varchar(255) not null,
    max_uses int unsigned null,
    used_count int unsigned not null default 0,
    expires_at datetime(3) not null,
    revoked_at datetime(3) null,
    revoked_by bigint unsigned null,
    created_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    unique key uk_family_invite_link_token (token_hash),
    key idx_family_invite_link_family (family_id, revoked_at, expires_at),
    constraint fk_family_invite_link_family foreign key (family_id) references families(id),
    constraint fk_family_invite_link_creator foreign key (created_by) references users(id),
    constraint fk_family_invite_link_revoker foreign key (revoked_by) references users(id),
    constraint chk_family_invite_link_uses check (max_uses is null or (max_uses >= 1 and used_count <= max_uses))
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

-- p12: join requests created via family invite link / qr (must be approved by owner/admin)
create table if not exists family_join_requests (
    id bigint unsigned not null auto_increment,
    family_id bigint unsigned not null,
    invite_link_id bigint unsigned not null,
    user_id bigint unsigned not null,
    status varchar(20) not null default 'PENDING',
    reviewed_by bigint unsigned null,
    review_note text null,
    reviewed_at datetime(3) null,
    created_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    key idx_family_join_req_family_status (family_id, status, created_at),
    key idx_family_join_req_user_status (user_id, status),
    constraint fk_family_join_req_family foreign key (family_id) references families(id),
    constraint fk_family_join_req_link foreign key (invite_link_id) references family_invite_links(id),
    constraint fk_family_join_req_user foreign key (user_id) references users(id),
    constraint fk_family_join_req_reviewer foreign key (reviewed_by) references users(id),
    constraint chk_family_join_req_status check (status in ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'))
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

-- p12: genealogy invite links / qr codes (requests flow into genealogy_link_requests for approval)
create table if not exists genealogy_invite_links (
    id bigint unsigned not null auto_increment,
    genealogy_id bigint unsigned not null,
    created_by bigint unsigned not null,
    token_hash varchar(255) not null,
    default_relationship_label varchar(100) not null default 'OTHER',
    max_uses int unsigned null,
    used_count int unsigned not null default 0,
    expires_at datetime(3) not null,
    revoked_at datetime(3) null,
    revoked_by bigint unsigned null,
    created_at datetime(3) not null default current_timestamp(3),
    primary key (id),
    unique key uk_genealogy_invite_link_token (token_hash),
    key idx_genealogy_invite_link_gen (genealogy_id, revoked_at, expires_at),
    constraint fk_genealogy_invite_link_gen foreign key (genealogy_id) references genealogies(id),
    constraint fk_genealogy_invite_link_creator foreign key (created_by) references users(id),
    constraint fk_genealogy_invite_link_revoker foreign key (revoked_by) references users(id),
    constraint chk_genealogy_invite_link_uses check (max_uses is null or (max_uses >= 1 and used_count <= max_uses))
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

alter table genealogy_link_requests
    add column invite_link_id bigint unsigned null after requested_by,
    add constraint fk_genealogy_link_req_invite_link foreign key (invite_link_id) references genealogy_invite_links(id);

