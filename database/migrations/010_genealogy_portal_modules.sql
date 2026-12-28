-- Migration 010: Genealogy Portal Modules (Categories, Posts, Library)
-- Follows AGENTS.md §7: bigint unsigned, datetime(3) UTC, utf8mb4, explicit FK & index names, lowercase SQL.

create table if not exists genealogy_categories (
    id bigint unsigned not null auto_increment,
    genealogy_id bigint unsigned not null,
    name varchar(150) not null,
    description varchar(500) null,
    sort_order int not null default 0,
    created_by bigint unsigned not null,
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    deleted_at datetime(3) null,
    primary key (id),
    key idx_genealogy_categories_scope (genealogy_id, deleted_at, sort_order),
    constraint fk_genealogy_categories_genealogy foreign key (genealogy_id) references genealogies(id),
    constraint fk_genealogy_categories_creator foreign key (created_by) references users(id)
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

create table if not exists genealogy_posts (
    id bigint unsigned not null auto_increment,
    genealogy_id bigint unsigned not null,
    category_id bigint unsigned null,
    title varchar(255) not null,
    summary varchar(500) null,
    content text not null,
    cover_media_id bigint unsigned null,
    status varchar(20) not null default 'PUBLISHED',
    pinned boolean not null default false,
    created_by bigint unsigned not null,
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    deleted_at datetime(3) null,
    primary key (id),
    key idx_genealogy_posts_scope (genealogy_id, deleted_at, pinned, created_at),
    key idx_genealogy_posts_category (category_id),
    constraint fk_genealogy_posts_genealogy foreign key (genealogy_id) references genealogies(id),
    constraint fk_genealogy_posts_category foreign key (category_id) references genealogy_categories(id),
    constraint fk_genealogy_posts_cover foreign key (cover_media_id) references media_files(id),
    constraint fk_genealogy_posts_creator foreign key (created_by) references users(id),
    constraint chk_genealogy_posts_status check (status in ('DRAFT', 'PUBLISHED'))
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

create table if not exists genealogy_library_items (
    id bigint unsigned not null auto_increment,
    genealogy_id bigint unsigned not null,
    media_file_id bigint unsigned not null,
    title varchar(200) not null,
    caption varchar(500) null,
    media_type varchar(20) not null default 'IMAGE',
    taken_date date null,
    uploaded_by bigint unsigned not null,
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    deleted_at datetime(3) null,
    primary key (id),
    key idx_genealogy_library_scope (genealogy_id, deleted_at, created_at),
    constraint fk_genealogy_library_genealogy foreign key (genealogy_id) references genealogies(id),
    constraint fk_genealogy_library_media foreign key (media_file_id) references media_files(id),
    constraint fk_genealogy_library_uploader foreign key (uploaded_by) references users(id),
    constraint chk_genealogy_library_type check (media_type in ('IMAGE', 'VIDEO'))
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;
