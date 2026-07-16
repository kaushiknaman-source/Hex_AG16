-- ============================================================================
-- Migration: add employees.email
-- Run this in Supabase SQL Editor AFTER schema.sql has already been applied.
-- (If you haven't run schema.sql yet, this is now included there directly —
-- no need to run this file separately for a brand-new project.)
-- ============================================================================

alter table employees add column if not exists email text;

comment on column employees.email is 'Employee''s real work email — used as the recipient for generated letters. Nullable so existing rows keep working; HR Operations should fill this in via the Employees UI or a follow-up update.';
