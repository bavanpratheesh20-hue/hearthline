-- Who admitted the resident, their relation, and the email for daily updates. Existing residents keep working (empty values).
alter table public."Residents"
  add column if not exists family_email text,
  add column if not exists guardian_name text,
  add column if not exists guardian_relation text;
notify pgrst, 'reload schema';
