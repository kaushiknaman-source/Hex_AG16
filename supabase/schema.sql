-- ============================================================================
-- HEXAGON_AG16 — Intelligent Workforce Automation Suite
-- Supabase PostgreSQL Schema
-- Design principle: ONE generic workflow engine (workflow_cases / workflow_stages)
-- powers every HR letter process. Confirmation is the first workflow_type;
-- Offer/Appointment/Promotion/Transfer/Exit/etc. plug into the SAME tables by
-- adding a row to workflow_types + a stage definition in code — no schema change.
-- ============================================================================

create extension if not exists "uuid-ossp";
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- ENUMS
-- ---------------------------------------------------------------------------
create type user_role as enum ('reporting_manager', 'hrbp', 'hr_operations', 'admin');
create type case_status as enum ('draft', 'in_progress', 'approved', 'rejected', 'completed', 'cancelled');
create type stage_status as enum ('pending', 'in_progress', 'completed', 'skipped', 'rejected');
create type case_priority as enum ('low', 'medium', 'high');
create type manager_recommendation as enum ('confirm', 'extend_probation');
create type hrbp_decision as enum ('approve', 'reject', 'modify');
create type letter_format as enum ('pdf', 'docx');
create type email_status as enum ('not_sent', 'queued', 'sent', 'failed');
create type notification_type as enum ('info', 'action_required', 'success', 'warning');

-- ---------------------------------------------------------------------------
-- USERS  (mirrors auth.users; extended profile + RBAC role)
-- ---------------------------------------------------------------------------
create table app_users (
  id uuid primary key default uuid_generate_v4() references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null,
  role user_role not null default 'reporting_manager',
  department text,
  job_title text,
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- EMPLOYEES  (master data — field names aligned to Hexagon's own HR export
-- format, see Sample_Data_Attrition_Analysis.xlsx column headers)
-- ---------------------------------------------------------------------------
create table employees (
  id uuid primary key default uuid_generate_v4(),
  employee_code text unique not null,
  full_name text not null,
  email text,
  entity_name text not null default 'Hexagon Geosystems India Pvt Ltd.',
  designation text not null,
  department text not null,
  division_function text,
  job_location text,
  gender text,
  date_of_joining date not null,
  probation_period_months int not null default 6,
  confirmation_due_date date generated always as ((date_of_joining + (probation_period_months * interval '1 month'))::date) stored,
  reporting_manager_id uuid references app_users(id),
  hrbp_id uuid references app_users(id),
  hod_id uuid references app_users(id),
  employment_status text not null default 'active', -- active | probation | confirmed | exited
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_employees_manager on employees(reporting_manager_id);
create index idx_employees_hrbp on employees(hrbp_id);
create index idx_employees_confirmation_due on employees(confirmation_due_date);

-- ---------------------------------------------------------------------------
-- WORKFLOW TYPES  (the extensible catalogue — add a row, no migration needed)
-- ---------------------------------------------------------------------------
create table workflow_types (
  id uuid primary key default uuid_generate_v4(),
  code text unique not null,          -- 'confirmation' | 'probation_extension' | 'offer_letter' | ...
  name text not null,
  description text,
  stage_definition jsonb not null,    -- ordered list of {key, label, role} — drives the engine
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- WORKFLOW CASES  (one row per running instance of any workflow_type)
-- ---------------------------------------------------------------------------
create sequence if not exists workflow_case_seq start 1;

create table workflow_cases (
  id uuid primary key default uuid_generate_v4(),
  case_number text unique not null default ('WF-' || to_char(now(), 'YYYYMM') || '-' || lpad(nextval('workflow_case_seq')::text, 5, '0')),
  workflow_type_id uuid not null references workflow_types(id),
  employee_id uuid not null references employees(id),
  status case_status not null default 'draft',
  current_stage text not null,        -- matches a `key` in workflow_types.stage_definition
  priority case_priority not null default 'medium',
  initiated_by uuid references app_users(id),
  due_date date,
  metadata jsonb not null default '{}'::jsonb,  -- workflow-specific extra fields
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

create index idx_cases_employee on workflow_cases(employee_id);
create index idx_cases_status on workflow_cases(status);
create index idx_cases_type on workflow_cases(workflow_type_id);

-- ---------------------------------------------------------------------------
-- WORKFLOW STAGES  (generic audit trail of every stage transition)
-- ---------------------------------------------------------------------------
create table workflow_stages (
  id uuid primary key default uuid_generate_v4(),
  workflow_case_id uuid not null references workflow_cases(id) on delete cascade,
  stage_key text not null,
  assigned_role user_role not null,
  assigned_user_id uuid references app_users(id),
  status stage_status not null default 'pending',
  comments text,
  ai_summary text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_stages_case on workflow_stages(workflow_case_id);

-- ---------------------------------------------------------------------------
-- MANAGER REVIEWS  (confirmation-workflow specific detail table)
-- ---------------------------------------------------------------------------
create table manager_reviews (
  id uuid primary key default uuid_generate_v4(),
  workflow_case_id uuid not null references workflow_cases(id) on delete cascade,
  reviewer_id uuid not null references app_users(id),
  recommendation manager_recommendation not null,
  performance_rating int check (performance_rating between 1 and 5),
  strengths text,
  areas_of_improvement text,
  extension_reason text,
  extension_months int,
  ai_generated_summary text,
  raw_notes text,
  submitted_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- HRBP REVIEWS
-- ---------------------------------------------------------------------------
create table hrbp_reviews (
  id uuid primary key default uuid_generate_v4(),
  workflow_case_id uuid not null references workflow_cases(id) on delete cascade,
  reviewer_id uuid not null references app_users(id),
  decision hrbp_decision not null,
  comments text,
  modified_recommendation manager_recommendation,
  decided_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- LETTER TEMPLATES  (docx source of truth + placeholder map, versioned)
-- ---------------------------------------------------------------------------
create table letter_templates (
  id uuid primary key default uuid_generate_v4(),
  workflow_type_id uuid not null references workflow_types(id),
  name text not null,
  storage_path text not null,        -- Supabase Storage path to the .docx
  placeholders jsonb not null default '[]'::jsonb,
  version int not null default 1,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- GENERATED LETTERS
-- ---------------------------------------------------------------------------
create table generated_letters (
  id uuid primary key default uuid_generate_v4(),
  workflow_case_id uuid not null references workflow_cases(id) on delete cascade,
  template_id uuid references letter_templates(id),
  storage_path_pdf text,
  storage_path_docx text,
  generated_by uuid references app_users(id),
  generated_at timestamptz not null default now(),
  sent_at timestamptz,
  email_status email_status not null default 'not_sent',
  recipient_email text
);

-- ---------------------------------------------------------------------------
-- AI INTERACTIONS  (log of every Claude API call for audit + cost tracking)
-- ---------------------------------------------------------------------------
create table ai_interactions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references app_users(id),
  workflow_case_id uuid references workflow_cases(id),
  feature_type text not null,  -- summarize | rewrite | draft_email | recommend | qa
  prompt text not null,
  response text not null,
  model text not null default 'claude-sonnet-4-6',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- AUDIT LOGS  (immutable trail across the whole platform)
-- ---------------------------------------------------------------------------
create table audit_logs (
  id uuid primary key default uuid_generate_v4(),
  actor_id uuid references app_users(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before jsonb,
  after jsonb,
  ip_address text,
  created_at timestamptz not null default now()
);

create index idx_audit_entity on audit_logs(entity_type, entity_id);

-- ---------------------------------------------------------------------------
-- NOTIFICATIONS
-- ---------------------------------------------------------------------------
create table notifications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references app_users(id) on delete cascade,
  title text not null,
  message text not null,
  type notification_type not null default 'info',
  link text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index idx_notifications_user on notifications(user_id, is_read);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_app_users_updated before update on app_users
  for each row execute function set_updated_at();
create trigger trg_employees_updated before update on employees
  for each row execute function set_updated_at();
create trigger trg_cases_updated before update on workflow_cases
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- ROW LEVEL SECURITY
-- ---------------------------------------------------------------------------
alter table app_users enable row level security;
alter table employees enable row level security;
alter table workflow_cases enable row level security;
alter table workflow_stages enable row level security;
alter table manager_reviews enable row level security;
alter table hrbp_reviews enable row level security;
alter table generated_letters enable row level security;
alter table notifications enable row level security;
alter table audit_logs enable row level security;

-- Admin & HR Operations: full read on everything (checked via app_users.role)
create policy admin_hr_ops_full_read on workflow_cases for select
  using (
    exists (select 1 from app_users u where u.id = auth.uid() and u.role in ('admin','hr_operations'))
  );

-- Reporting managers: only cases for their direct reports
create policy manager_own_reports on workflow_cases for select
  using (
    exists (
      select 1 from employees e
      where e.id = workflow_cases.employee_id
      and e.reporting_manager_id = auth.uid()
    )
  );

-- HRBP: only cases for employees they support
create policy hrbp_own_employees on workflow_cases for select
  using (
    exists (
      select 1 from employees e
      where e.id = workflow_cases.employee_id
      and e.hrbp_id = auth.uid()
    )
  );

create policy notifications_own on notifications for select using (user_id = auth.uid());
create policy notifications_own_update on notifications for update using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- SEED: workflow_types — Confirmation is fully wired; others are registered
-- so the SAME engine can onboard them next by adding a stage_definition +
-- letter template, with zero schema changes.
-- ---------------------------------------------------------------------------
insert into workflow_types (code, name, description, stage_definition) values
('confirmation', 'Employee Confirmation', 'Probation-to-confirmation review and letter workflow',
  '[
    {"key":"case_created","label":"Case Created","role":"hr_operations"},
    {"key":"manager_review","label":"Manager Review","role":"reporting_manager"},
    {"key":"hrbp_review","label":"HRBP Review","role":"hrbp"},
    {"key":"letter_generation","label":"Generate Letter","role":"hr_operations"},
    {"key":"email_sent","label":"Send Email","role":"hr_operations"},
    {"key":"closed","label":"Closed","role":"hr_operations"}
  ]'::jsonb),
('probation_extension', 'Probation Extension', 'Extension of probation with revised review date',
  '[
    {"key":"case_created","label":"Case Created","role":"hr_operations"},
    {"key":"manager_review","label":"Manager Review","role":"reporting_manager"},
    {"key":"hrbp_review","label":"HRBP Review","role":"hrbp"},
    {"key":"letter_generation","label":"Generate Letter","role":"hr_operations"},
    {"key":"email_sent","label":"Send Email","role":"hr_operations"},
    {"key":"closed","label":"Closed","role":"hr_operations"}
  ]'::jsonb),
('offer_letter', 'Offer Letter', 'New hire offer letter issuance', '[{"key":"case_created","label":"Case Created","role":"hr_operations"},{"key":"letter_generation","label":"Generate Letter","role":"hr_operations"},{"key":"email_sent","label":"Send Email","role":"hr_operations"},{"key":"closed","label":"Closed","role":"hr_operations"}]'::jsonb),
('appointment_letter', 'Appointment Letter', 'Formal appointment letter', '[{"key":"case_created","label":"Case Created","role":"hr_operations"},{"key":"letter_generation","label":"Generate Letter","role":"hr_operations"},{"key":"email_sent","label":"Send Email","role":"hr_operations"},{"key":"closed","label":"Closed","role":"hr_operations"}]'::jsonb),
('salary_review', 'Salary Review', 'Compensation revision workflow', '[{"key":"case_created","label":"Case Created","role":"hr_operations"},{"key":"manager_review","label":"Manager Review","role":"reporting_manager"},{"key":"hrbp_review","label":"HRBP Review","role":"hrbp"},{"key":"letter_generation","label":"Generate Letter","role":"hr_operations"},{"key":"email_sent","label":"Send Email","role":"hr_operations"},{"key":"closed","label":"Closed","role":"hr_operations"}]'::jsonb),
('promotion', 'Promotion', 'Role/grade promotion workflow', '[{"key":"case_created","label":"Case Created","role":"hr_operations"},{"key":"manager_review","label":"Manager Review","role":"reporting_manager"},{"key":"hrbp_review","label":"HRBP Review","role":"hrbp"},{"key":"letter_generation","label":"Generate Letter","role":"hr_operations"},{"key":"email_sent","label":"Send Email","role":"hr_operations"},{"key":"closed","label":"Closed","role":"hr_operations"}]'::jsonb),
('transfer', 'Transfer', 'Department/location transfer workflow', '[{"key":"case_created","label":"Case Created","role":"hr_operations"},{"key":"hrbp_review","label":"HRBP Review","role":"hrbp"},{"key":"letter_generation","label":"Generate Letter","role":"hr_operations"},{"key":"email_sent","label":"Send Email","role":"hr_operations"},{"key":"closed","label":"Closed","role":"hr_operations"}]'::jsonb),
('exit', 'Exit', 'Resignation / separation workflow', '[{"key":"case_created","label":"Case Created","role":"hr_operations"},{"key":"hrbp_review","label":"HRBP Review","role":"hrbp"},{"key":"letter_generation","label":"Generate Letter","role":"hr_operations"},{"key":"email_sent","label":"Send Email","role":"hr_operations"},{"key":"closed","label":"Closed","role":"hr_operations"}]'::jsonb),
('experience_letter', 'Experience Letter', 'Post-exit experience letter', '[{"key":"case_created","label":"Case Created","role":"hr_operations"},{"key":"letter_generation","label":"Generate Letter","role":"hr_operations"},{"key":"email_sent","label":"Send Email","role":"hr_operations"},{"key":"closed","label":"Closed","role":"hr_operations"}]'::jsonb),
('relieving_letter', 'Relieving Letter', 'Formal relieving confirmation', '[{"key":"case_created","label":"Case Created","role":"hr_operations"},{"key":"letter_generation","label":"Generate Letter","role":"hr_operations"},{"key":"email_sent","label":"Send Email","role":"hr_operations"},{"key":"closed","label":"Closed","role":"hr_operations"}]'::jsonb);
