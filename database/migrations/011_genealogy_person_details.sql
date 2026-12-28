-- Migration 011: Rich traditional Vietnamese genealogy person details (cp.giaphadaiviet.vn parity)
-- Note: avatar_media_id already exists on genealogy_persons in base schema.

alter table genealogy_persons
    add column birth_order int null after gender,
    add column lunar_birth_date varchar(50) null after birth_date,
    add column lunar_death_date varchar(50) null after death_date,
    add column burial_place varchar(255) null after death_place,
    add column occupation varchar(200) null after burial_place,
    add column phone varchar(30) null after occupation,
    add column address varchar(255) null after phone;
