-- Migration 003: Add show_phone privacy flag to users
alter table users
    add column show_phone tinyint(1) not null default 1 after phone;
