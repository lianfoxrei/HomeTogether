-- migration 017: widen family_members.family_title to varchar(60) to support custom family roles
alter table family_members
    modify column family_title varchar(60) null;
