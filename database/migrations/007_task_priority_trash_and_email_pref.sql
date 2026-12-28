-- Migration 007: Task priority/important, Budget 7-day soft-delete, User task email preference
alter table family_tasks
    add column priority varchar(20) not null default 'MEDIUM' after status,
    add column is_important tinyint(1) not null default 0 after priority;

alter table family_budgets
    add column deleted_at datetime(3) null after updated_at;

alter table users
    add column email_task_reminders_enabled tinyint(1) not null default 1 after email_schedule_reminders_enabled;
