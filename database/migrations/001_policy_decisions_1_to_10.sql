-- migration: 001_policy_decisions_1_to_10.sql
-- aligns mysql 8.0.16+ schema with the 10 finalized product-policy decisions (2026-12-17)
-- backward-compatible: adds columns/constraints/tables without discarding user data.

-- p1: max 1 active owner and max 1 active admin per family (one user may hold both via is_admin)
alter table family_members
    add column is_admin boolean not null default false after role,
    add column active_owner_guard bigint unsigned generated always as (
        case when status = 'ACTIVE' and role = 'OWNER' then family_id else null end
    ) stored,
    add column active_admin_guard bigint unsigned generated always as (
        case when status = 'ACTIVE' and (role = 'ADMIN' or is_admin = true) then family_id else null end
    ) stored,
    add unique key uk_family_single_active_owner (active_owner_guard),
    add unique key uk_family_single_active_admin (active_admin_guard);

-- p2: default representative is creator / designated user; changing representative requires mutual consent
alter table families
    add column default_representative_user_id bigint unsigned null after created_by,
    add constraint fk_families_default_representative
        foreign key (default_representative_user_id) references users(id);

update families
set default_representative_user_id = created_by
where default_representative_user_id is null;

create table if not exists genealogy_representative_change_requests (
    id bigint unsigned not null auto_increment,
    genealogy_family_id bigint unsigned not null,
    current_representative_id bigint unsigned not null,
    proposed_representative_id bigint unsigned not null,
    requested_by bigint unsigned not null,
    current_rep_consented_at datetime(3) null,
    proposed_rep_consented_at datetime(3) null,
    status varchar(20) not null default 'PENDING',
    reason text null,
    resolved_at datetime(3) null,
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    primary key (id),
    key idx_rep_change_link_status (genealogy_family_id, status, created_at),
    constraint fk_rep_change_link foreign key (genealogy_family_id) references genealogy_families(id),
    constraint fk_rep_change_current foreign key (current_representative_id) references users(id),
    constraint fk_rep_change_proposed foreign key (proposed_representative_id) references users(id),
    constraint fk_rep_change_requester foreign key (requested_by) references users(id),
    constraint chk_rep_change_distinct check (current_representative_id <> proposed_representative_id),
    constraint chk_rep_change_status check (status in ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'))
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

-- p4: track family disconnect during an open vote (uncast ballot not counted, cast ballot preserved)
alter table genealogy_vote_electorates
    add column link_status varchar(20) not null default 'ACTIVE' after representative_user_id,
    add column disconnected_at datetime(3) null after link_status,
    add constraint chk_vote_electorate_link_status check (link_status in ('ACTIVE', 'DISCONNECTED'));

-- p5, p6, p7: early close on irreversible result, auto-finalize, and owner_succession vote type
alter table genealogy_votes
    drop check chk_genealogy_votes_type,
    add column closed_early boolean not null default false after status,
    add column close_reason varchar(50) null after closed_early,
    add column auto_finalized boolean not null default true after close_reason,
    add constraint chk_genealogy_votes_type check (vote_type in ('DELETE_BRANCH', 'DELETE_GENEALOGY', 'OWNER_SUCCESSION')),
    add constraint chk_genealogy_votes_close_reason check (
        close_reason is null or close_reason in (
            'DEADLINE',
            'EARLY_IRREVERSIBLE_PASS',
            'EARLY_IRREVERSIBLE_REJECT',
            'EARLY_UNANIMOUS',
            'CANCELLED'
        )
    );

-- p7: 90-day inactivity threshold & reminder email checkpoints (day 75, 85, 90)
alter table genealogies
    add column inactivity_threshold_days int unsigned not null default 90 after status,
    add column owner_last_active_at datetime(3) null after inactivity_threshold_days,
    add column inactivity_reminder_75_sent_at datetime(3) null after owner_last_active_at,
    add column inactivity_reminder_85_sent_at datetime(3) null after inactivity_reminder_75_sent_at,
    add column inactivity_reminder_90_sent_at datetime(3) null after inactivity_reminder_85_sent_at;

alter table genealogy_succession_requests
    add column trigger_type varchar(30) not null default 'MANUAL' after reason,
    add column vote_id bigint unsigned null after trigger_type,
    add constraint fk_genealogy_succession_vote foreign key (vote_id) references genealogy_votes(id),
    add constraint chk_genealogy_succession_trigger check (trigger_type in ('MANUAL', 'INACTIVITY_AUTO_ADMIN', 'INACTIVITY_VOTE'));

-- p8: 30-day trash retention before permanent deletion
alter table genealogy_trash_items
    add column expires_at datetime(3) null after deleted_at,
    add key idx_genealogy_trash_expires (expires_at);

update genealogy_trash_items
set expires_at = date_add(deleted_at, interval 30 day)
where expires_at is null;

-- p9: relationship label on n-n family <-> genealogy links, invitations, and requests
alter table genealogy_families
    add column relationship_label varchar(100) not null default 'OTHER' after representative_user_id;

alter table genealogy_invitations
    add column relationship_label varchar(100) not null default 'OTHER' after invited_representative_id;

alter table genealogy_link_requests
    add column relationship_label varchar(100) not null default 'OTHER' after requested_by;
