-- ============================================================================
-- Demo seed data. Run AFTER schema.sql, and AFTER creating matching users in
-- Supabase Auth (email/password) — app_users.id must equal auth.users.id.
--
-- Suggested demo accounts to create in Supabase Auth first (any password):
--   admin@hexagon.com             -> admin
--   priya.menon@hexagon.com       -> hr_operations
--   arjun.rao@hexagon.com         -> reporting_manager
--   neha.verma@hexagon.com        -> hrbp
-- Then replace the UUID placeholders below with the real auth.users.id values
-- (Supabase Dashboard -> Authentication -> Users -> copy UUID).
-- ============================================================================

insert into app_users (id, email, full_name, role, department, job_title) values
('00000000-0000-0000-0000-000000000001', 'admin@hexagon.com', 'Rohit Kaushik', 'admin', 'Human Resources', 'Chief Human Resources Officer'),
('00000000-0000-0000-0000-000000000002', 'priya.menon@hexagon.com', 'Priya Menon', 'hr_operations', 'Human Resources', 'HR Operations Lead'),
('00000000-0000-0000-0000-000000000003', 'arjun.rao@hexagon.com', 'Arjun Rao', 'reporting_manager', 'Engineering', 'Engineering Manager'),
('00000000-0000-0000-0000-000000000004', 'neha.verma@hexagon.com', 'Neha Verma', 'hrbp', 'Human Resources', 'HR Business Partner')
on conflict (id) do nothing;

-- System service account used by the daily cron job to auto-open cases.
-- Set SYSTEM_HR_OPERATIONS_USER_ID in your env to this id.
insert into app_users (id, email, full_name, role, department, job_title) values
('00000000-0000-0000-0000-000000000099', 'hr-automation@hexagon.com', 'HR Automation (System)', 'hr_operations', 'Human Resources', 'Service Account')
on conflict (id) do nothing;

-- Sample employees — field values in the shape of Hexagon's own HR export
-- (Entity Name, Division/Function, Job Location, HRBP, Reporting Manager).
insert into employees (
  employee_code, full_name, email, entity_name, designation, department, division_function,
  job_location, gender, date_of_joining, probation_period_months,
  reporting_manager_id, hrbp_id, employment_status
) values
('EMP10234', 'Rahul Sharma', 'rahul.sharma@hexagon.com', 'Hexagon Geosystems India Pvt Ltd.', 'Software Engineer', 'Engineering', 'ALI', 'Hyderabad', 'Male', current_date - interval '5 months', 6, '00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000004', 'probation'),
('EMP10087', 'Priya Singh', 'priya.singh@hexagon.com', 'Hexagon Geosystems India Pvt Ltd.', 'Marketing Associate', 'Marketing', 'Corporate', 'Gurugram', 'Female', current_date - interval '5 months 10 days', 6, '00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000004', 'probation'),
('EMP10567', 'Ankit Jain', 'ankit.jain@hexagon.com', 'Hexagon Geosystems India Pvt Ltd.', 'Finance Analyst', 'Finance', 'Corporate', 'Gurugram', 'Male', current_date - interval '6 months 2 days', 6, '00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000004', 'probation'),
('EMP10123', 'Neha Verma', 'neha.verma.emp@hexagon.com', 'Hexagon Geosystems India Pvt Ltd.', 'HR Coordinator', 'Human Resources', 'Corporate', 'Gurugram', 'Female', current_date - interval '5 months 20 days', 6, '00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000004', 'probation'),
('EMP10345', 'Vikram Patel', 'vikram.patel@hexagon.com', 'Hexagon Geosystems India Pvt Ltd.', 'DevOps Engineer', 'Engineering', 'ALI', 'Hyderabad', 'Male', current_date - interval '4 months 15 days', 6, '00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000004', 'probation')
on conflict (employee_code) do nothing;
