-- migration 014: genealogy library albums, external image URLs, and system admin flag

create table if not exists genealogy_library_albums (
    id bigint unsigned not null auto_increment,
    genealogy_id bigint unsigned not null,
    title varchar(200) not null,
    description varchar(1000) null,
    cover_media_id bigint unsigned null,
    cover_url varchar(1000) null,
    created_by bigint unsigned not null,
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    deleted_at datetime(3) null,
    primary key (id),
    key idx_genealogy_library_albums_gid (genealogy_id, deleted_at, created_at, id),
    constraint fk_genealogy_library_albums_genealogy foreign key (genealogy_id) references genealogies (id)
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

alter table genealogy_library_items
    modify column media_file_id bigint unsigned null,
    add column album_id bigint unsigned null after genealogy_id,
    add column external_url varchar(1000) null after media_file_id,
    add key idx_genealogy_library_items_album (album_id, deleted_at, created_at, id),
    add constraint fk_genealogy_library_items_album foreign key (album_id) references genealogy_library_albums (id);

alter table genealogy_persons
    add column avatar_external_url varchar(1000) null after avatar_media_id;

alter table users
    add column is_system_admin tinyint(1) not null default 0 after status;

-- promote primary dev/owner accounts to system admin for web administration
update users
set is_system_admin = 1
where email in ('minh.nguyen@hometogether.vn', 'luyen28042006@gmail.com');

-- create a default album for existing library items per genealogy so existing seed items appear inside an album
insert into genealogy_library_albums (genealogy_id, title, description, created_by)
select distinct i.genealogy_id, 'Album Lưu trữ Dòng họ', 'Tư liệu ảnh và video lưu trữ chung của dòng họ', i.uploaded_by
from genealogy_library_items i
where i.deleted_at is null
  and i.album_id is null
  and not exists (
      select 1 from genealogy_library_albums a
      where a.genealogy_id = i.genealogy_id and a.deleted_at is null
  );

update genealogy_library_items i
join (
    select genealogy_id, min(id) as album_id
    from genealogy_library_albums
    where deleted_at is null
    group by genealogy_id
) a on a.genealogy_id = i.genealogy_id
set i.album_id = a.album_id
where i.album_id is null;
