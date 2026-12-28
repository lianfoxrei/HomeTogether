-- Migration 004: Soft delete for savings_goals + savings_goal_contributions history table
alter table savings_goals
    add column deleted_at datetime(3) null after updated_at,
    add index idx_savings_goals_deleted_at (deleted_at);

create table if not exists savings_goal_contributions (
    id bigint unsigned not null auto_increment,
    savings_goal_id bigint unsigned not null,
    family_id bigint unsigned not null,
    user_id bigint unsigned not null,
    amount decimal(15,2) not null,
    contributed_at date not null,
    note varchar(500) null,
    created_at datetime(3) not null default current_timestamp(3),
    updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
    deleted_at datetime(3) null,
    primary key (id),
    key idx_sgc_goal_deleted (savings_goal_id, deleted_at),
    key idx_sgc_family_deleted (family_id, deleted_at),
    key idx_sgc_user (user_id),
    constraint fk_sgc_goal foreign key (savings_goal_id) references savings_goals (id),
    constraint fk_sgc_family foreign key (family_id) references families (id),
    constraint fk_sgc_user foreign key (user_id) references users (id)
) engine=innodb default charset=utf8mb4 collate=utf8mb4_unicode_ci;
