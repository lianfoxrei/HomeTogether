-- Migration 012: Add human-shareable invite code column to existing genealogy_invite_links table

alter table genealogy_invite_links
    add column code varchar(32) null after token_hash,
    add unique key uk_genealogy_invite_links_code (code);
