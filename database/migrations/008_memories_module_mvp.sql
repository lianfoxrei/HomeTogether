-- 008_memories_module_mvp.sql
-- memories module mvp 1.0 (docs/MEMORIES_MODULE.md)
-- extend album_media with per-album metadata (family_id, title, taken_date, location_name, event_id, tagged_user_ids_json, updated_at)
-- and memories (stories) with event_id, location_name, tagged_user_ids_json

alter table album_media
    add column family_id bigint unsigned not null after album_id,
    add column title varchar(200) null after uploaded_by,
    add column taken_date date null after caption,
    add column location_name varchar(200) null after taken_date,
    add column event_id bigint unsigned null after location_name,
    add column tagged_user_ids_json text null after event_id,
    add column updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3) after created_at,
    add key idx_album_media_family (family_id, created_at),
    add key idx_album_media_event (event_id),
    add constraint fk_album_media_family foreign key (family_id) references families (id);

alter table memories
    add column event_id bigint unsigned null after album_id,
    add column location_name varchar(200) null after memory_date,
    add column tagged_user_ids_json text null after location_name;
