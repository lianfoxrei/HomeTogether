-- Migration 002: Add receipt_media_id to finance_transactions for authorized receipt uploads
alter table finance_transactions
    add column receipt_media_id bigint unsigned null after description,
    add index idx_finance_transactions_receipt_media (receipt_media_id);
