begin;

alter table public.work_ideas
  add column title text not null default 'Idée de travaux'
    check (char_length(btrim(title)) between 1 and 200),
  add column status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected'));

revoke insert on public.work_ideas from authenticated;
grant insert (title, body) on public.work_ideas to authenticated;

create function public.review_work_idea(
  p_idea_id uuid, p_decision text, p_title text default null, p_body text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  idea_status text;
begin
  if not (select public.is_verified_user()) or not (select public.is_site_owner()) then
    raise exception 'admin_required';
  end if;
  if p_decision is null or p_decision not in ('approved', 'rejected') then
    raise exception 'invalid_decision';
  end if;

  select status into idea_status from public.work_ideas where id = p_idea_id for update;
  if not found then raise exception 'idea_not_found'; end if;
  if idea_status <> 'pending' then raise exception 'idea_already_reviewed'; end if;

  if p_decision = 'approved' then
    if p_title is null or char_length(btrim(p_title)) not between 1 and 200
      or p_body is null or char_length(btrim(p_body)) not between 1 and 500 then
      raise exception 'invalid_small_work';
    end if;
    insert into public.small_works (title, body)
    values (btrim(p_title), btrim(p_body));
  end if;

  update public.work_ideas set status = p_decision where id = p_idea_id;
end;
$$;

revoke all on function public.review_work_idea(uuid, text, text, text) from public, anon;
grant execute on function public.review_work_idea(uuid, text, text, text) to authenticated;

commit;
