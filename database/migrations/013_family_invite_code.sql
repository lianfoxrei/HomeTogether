-- Migration 013: Add human-shareable invite code column (FAM-XXXXXXXX) to family_invite_links

alter table family_invite_links
    add column code varchar(32) null after token_hash,
    add unique key uk_family_invite_links_code (code);
