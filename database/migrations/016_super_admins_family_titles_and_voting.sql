-- migration 016: 3 immutable SUPER_ADMINs, family_members.family_title, and single-family parent+creator voting keys

-- 1. All 3 designated accounts are primary SUPER_ADMINs (password: 12345678)
update users
set is_system_admin = 1,
    system_role = 'SUPER_ADMIN',
    status = 'ACTIVE',
    deleted_at = null
where email in ('admin@hometogether.vn', 'luyen28042006@gmail.com', 'lianfoxrei@gmail.com');

-- 2. Family member title (FATHER, MOTHER, CHILD, GRANDFATHER, GRANDMOTHER, SIBLING, OTHER)
alter table family_members
    add column family_title varchar(30) null after is_admin;

-- Seed sample titles for existing sample family members so testing works immediately
update family_members fm
join users u on u.id = fm.user_id
set fm.family_title = case
    when u.email = 'minh.nguyen@hometogether.vn' then 'FATHER'
    when u.email = 'lan.tran@hometogether.vn' then 'MOTHER'
    when u.email = 'an.nguyen@hometogether.vn' then 'CHILD'
    else fm.family_title
end
where fm.family_title is null;

-- 3. Allow multiple voters (Father, Mother, Creator) from the same family when a genealogy has 1 linked family
alter table genealogy_vote_electorates
    add key idx_vote_electorate_vote (vote_id),
    drop index uk_vote_electorate_family,
    add unique key uk_vote_electorate_family_user (vote_id, family_id, representative_user_id);

alter table genealogy_vote_ballots
    add key idx_vote_ballots_vote (vote_id),
    drop index uk_vote_ballot_family,
    add unique key uk_vote_ballot_family_user (vote_id, family_id, representative_user_id);
