-- migration 016: family_members.family_title and single-family parent+creator voting keys
-- NOTE: SUPER_ADMIN accounts are provisioned exclusively via environment variables (.env).

-- 1. Family member title (FATHER, MOTHER, CHILD, GRANDFATHER, GRANDMOTHER, SIBLING, OTHER)
alter table family_members
    add column family_title varchar(30) null after is_admin;

-- Seed sample titles for sample family members so testing works immediately
update family_members fm
join users u on u.id = fm.user_id
set fm.family_title = case
    when u.email = 'minh.nguyen@hometogether.vn' then 'FATHER'
    when u.email = 'lan.tran@hometogether.vn' then 'MOTHER'
    when u.email = 'an.nguyen@hometogether.vn' then 'CHILD'
    else fm.family_title
end
where fm.family_title is null;

-- 2. Allow multiple voters (Father, Mother, Creator) from the same family when a genealogy has 1 linked family
alter table genealogy_vote_electorates
    add key idx_vote_electorate_vote (vote_id),
    drop index uk_vote_electorate_family,
    add unique key uk_vote_electorate_family_user (vote_id, family_id, representative_user_id);

alter table genealogy_vote_ballots
    add key idx_vote_ballots_vote (vote_id),
    drop index uk_vote_ballot_family,
    add unique key uk_vote_ballot_family_user (vote_id, family_id, representative_user_id);
