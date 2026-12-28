-- migration 018: allow SYSTEM scope in audit_logs and all genealogy entity types in genealogy_trash_items

alter table audit_logs
    drop check chk_audit_scope,
    add constraint chk_audit_scope check (scope_type in ('USER', 'FAMILY', 'GENEALOGY', 'SYSTEM'));

alter table genealogy_trash_items
    drop check chk_genealogy_trash_type,
    add constraint chk_genealogy_trash_type check (
        entity_type in ('PERSON', 'NOTE', 'BRANCH', 'CATEGORY', 'POST', 'EVENT', 'ALBUM', 'LIBRARY_ITEM')
    );
