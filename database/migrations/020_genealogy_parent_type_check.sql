-- 020_genealogy_parent_type_check.sql
-- expand chk_genealogy_relationship_parent_type to allow ADOPTED and OUT_OF_WEDLOCK

alter table genealogy_relationships
    drop check chk_genealogy_relationship_parent_type;

alter table genealogy_relationships
    add constraint chk_genealogy_relationship_parent_type
        check (
            (relationship_type = 'PARENT' and (parent_type is null or parent_type in ('BIOLOGICAL', 'ADOPTED', 'OUT_OF_WEDLOCK', 'ADOPTIVE', 'STEP', 'UNKNOWN')))
            or (relationship_type <> 'PARENT' and parent_type is null)
        );
