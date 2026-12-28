-- Migration 006: User birthday visibility & hide birth year privacy settings
alter table users
    add column show_birthday_to_family tinyint(1) not null default 1 after email_schedule_reminders_enabled,
    add column hide_birth_year tinyint(1) not null default 0 after show_birthday_to_family;
