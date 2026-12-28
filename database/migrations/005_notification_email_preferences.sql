-- Migration 005: User email notification preferences (budget 100% alert & schedule reminders)
alter table users
    add column email_budget_alerts_enabled tinyint(1) not null default 1 after show_phone,
    add column email_schedule_reminders_enabled tinyint(1) not null default 1 after email_budget_alerts_enabled;
