-- Saves the Gemini review of a new incident or claim, and returns the record's real ID.
-- The SNS reply holds only the review, not the ID, so if rid is unknown we use the newest unreviewed record.
-- Run in Supabase on 23 Dec 2026. It calls the older save_ai_review(), which stays as it was.
create or replace function public.save_ai_review_id(kind text, rid text, f jsonb)
returns text language plpgsql security definer set search_path to 'public' as $function$
declare t text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if kind = 'incident' then
    select incident_id into t from "Incidents" where incident_id = rid;
    if t is null then select incident_id into t from "Incidents" where ai_summary is null and created_at > now() - interval '5 minutes' order by created_at desc limit 1; end if;
  elsif kind = 'claim' then
    select claim_id into t from "Reimbursements" where claim_id = rid;
    if t is null then select claim_id into t from "Reimbursements" where review_summary is null and created_at > now() - interval '5 minutes' order by created_at desc limit 1; end if;
  end if;
  if t is not null then perform public.save_ai_review(kind, t, f); end if;
  return t;
end $function$;
revoke all on function public.save_ai_review_id(text, text, jsonb) from public, anon;
grant execute on function public.save_ai_review_id(text, text, jsonb) to authenticated;
notify pgrst, 'reload schema';
