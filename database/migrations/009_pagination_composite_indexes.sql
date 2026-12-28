-- Migration 009: Composite indexes for deterministic & keyset pagination (MySQL 8 InnoDB)
-- Note: InnoDB automatically appends primary key (id) to every secondary index.
-- audit_logs (idx_audit_scope_time) and login_history (idx_login_history_user_time)
-- already support Backward index scan on (..., timestamp desc, id desc) without redundant indexes.

create index idx_notifications_user_created
    on notifications (user_id, created_at);

create index idx_transactions_family_del_date_created
    on finance_transactions (family_id, deleted_at, transaction_date, created_at);

create index idx_family_tasks_family_del_created
    on family_tasks (family_id, deleted_at, created_at);
