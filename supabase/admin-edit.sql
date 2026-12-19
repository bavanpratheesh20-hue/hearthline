-- Hearthline: admin-only Edit and Delete for Residents and Tasks, straight from the app (0 SNS credits).
-- SNS workflows use the secret key, which skips these rules, so they keep working as before.
-- Caregivers and signed-out visitors cannot read, change or delete these tables directly.

alter table public."Residents" enable row level security;
alter table public."Tasks"     enable row level security;

grant select, update, delete on public."Residents" to authenticated;
grant select, update, delete on public."Tasks"     to authenticated;

drop policy if exists "admins read residents"   on public."Residents";
drop policy if exists "admins update residents" on public."Residents";
drop policy if exists "admins delete residents" on public."Residents";
create policy "admins read residents"   on public."Residents" for select to authenticated using (public.is_admin());
create policy "admins update residents" on public."Residents" for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins delete residents" on public."Residents" for delete to authenticated using (public.is_admin());

drop policy if exists "admins read tasks"   on public."Tasks";
drop policy if exists "admins update tasks" on public."Tasks";
drop policy if exists "admins delete tasks" on public."Tasks";
create policy "admins read tasks"   on public."Tasks" for select to authenticated using (public.is_admin());
create policy "admins update tasks" on public."Tasks" for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins delete tasks" on public."Tasks" for delete to authenticated using (public.is_admin());

-- Check: should list the 6 policies above (and any older ones).
select tablename, policyname, cmd, roles from pg_policies where tablename in ('Residents', 'Tasks') order by 1, 2;
