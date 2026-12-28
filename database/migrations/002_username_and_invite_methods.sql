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
