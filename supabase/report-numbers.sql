-- Makes the numbers the AI summary reads match the app's rules (views only, no data is changed).
-- Overdue = not completed, not cancelled, and more than 30 minutes past the due time in India.
-- compliance_issues now counts overdue tasks; before, it counted the "Compliance" table, which nothing fills.
create or replace view public.compliance_overdue as
select task_id, resident_id, task_title, priority, due_date, due_time, assigned_worker_id, status, reassigned_from,
  'Overdue'::text as compliance_status
from "Tasks"
where lower(coalesce(status, '')) not in ('completed', 'cancelled')
  and due_date + coalesce(due_time, '23:59'::time) + interval '30 minutes' < now() at time zone 'Asia/Kolkata';

create or replace view public.dashboard_stats as
select
  (select count(*) from "Residents") as total_residents,
  (select count(*) from "Incidents") as total_incidents,
  (select count(*) from "Reimbursements") as total_reimbursements,
  (select count(*) from "Tasks" where lower(coalesce(status, '')) not in ('completed', 'cancelled')) as pending_tasks,
  (select count(*) from compliance_overdue) as overdue_tasks,
  (select count(*) from compliance_overdue) as compliance_issues;

-- Family email for the daily update (beside WhatsApp).
alter table public."Residents" add column if not exists family_email text;
