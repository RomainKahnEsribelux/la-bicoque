begin;

create table public.member_access_requests (
  user_id uuid primary key references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved')),
  requested_at timestamptz not null default now(),
  approved_at timestamptz,
  approved_by uuid references auth.users(id) on delete set null,
  check ((status = 'pending' and approved_at is null and approved_by is null)
    or (status = 'approved' and approved_at is not null))
);

alter table public.member_access_requests enable row level security;
revoke all on public.member_access_requests from public, anon, authenticated;

insert into public.member_access_requests(user_id, status, requested_at, approved_at)
select u.id,
  case when u.email_confirmed_at is not null or exists (
    select 1 from public.site_owners o where o.user_id = u.id
  ) then 'approved' else 'pending' end,
  coalesce(u.created_at, now()),
  case when u.email_confirmed_at is not null or exists (
    select 1 from public.site_owners o where o.user_id = u.id
  ) then coalesce(u.email_confirmed_at, u.created_at, now()) end
from auth.users u
on conflict (user_id) do nothing;

create function public.ensure_member_access_request() returns trigger
language plpgsql security definer set search_path = '' as $$
declare trusted_admin boolean;
begin
  trusted_admin := new.email_confirmed_at is not null and exists (
    select 1 from public.admin_allowlist where email = lower(new.email)
  );
  if tg_op = 'INSERT' then
    insert into public.member_access_requests(user_id, status, requested_at, approved_at)
    values (new.id, case when trusted_admin then 'approved' else 'pending' end,
      coalesce(new.created_at, now()), case when trusted_admin then now() end)
    on conflict (user_id) do nothing;
  elsif trusted_admin then
    update public.member_access_requests
    set status = 'approved', approved_at = coalesce(approved_at, now())
    where user_id = new.id and status = 'pending';
  end if;
  return new;
end $$;

create trigger member_access_on_auth_change
after insert or update of email_confirmed_at, email on auth.users
for each row execute function public.ensure_member_access_request();
revoke all on function public.ensure_member_access_request() from public, anon, authenticated;

create function public.approve_site_owner_access() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.member_access_requests
  set status = 'approved', approved_at = coalesce(approved_at, now()),
    approved_by = coalesce(approved_by, auth.uid())
  where user_id = new.user_id and status = 'pending';
  return new;
end $$;

create trigger site_owner_approves_member_access
after insert on public.site_owners
for each row execute function public.approve_site_owner_access();
revoke all on function public.approve_site_owner_access() from public, anon, authenticated;

create or replace function public.is_verified_user()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.member_access_requests
    where user_id = (select auth.uid()) and status = 'approved'
  );
$$;
revoke all on function public.is_verified_user() from public, anon;
grant execute on function public.is_verified_user() to authenticated;

create or replace function public.require_verified_member() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then
    raise exception using errcode = '42501', message = 'not_authenticated';
  end if;
  if not exists (
    select 1 from public.member_access_requests
    where user_id = uid and status = 'approved'
  ) then
    raise exception using errcode = '42501', message = 'member_approval_required';
  end if;
  return uid;
end $$;
revoke all on function public.require_verified_member() from public, anon;
grant execute on function public.require_verified_member() to authenticated;

create function public.get_my_member_access_status() returns text
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := auth.uid(); current_status text;
begin
  if uid is null then raise exception using errcode = '42501', message = 'not_authenticated'; end if;
  select status into current_status
  from public.member_access_requests where user_id = uid;
  return coalesce(current_status, 'pending');
end $$;
revoke all on function public.get_my_member_access_status() from public, anon;
grant execute on function public.get_my_member_access_status() to authenticated;

create function public.owner_list_pending_member_access()
returns table(user_id uuid, email text, first_name text, last_name text, branch text, requested_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_verified_member();
  if not public.is_site_owner() then raise exception 'owner_required'; end if;
  return query
    select r.user_id, u.email::text,
      left(coalesce(u.raw_user_meta_data ->> 'first_name', ''), 80),
      left(coalesce(u.raw_user_meta_data ->> 'last_name', ''), 80),
      case when u.raw_user_meta_data ->> 'branch' in ('max-leo', 'gustave', 'helene')
        then u.raw_user_meta_data ->> 'branch' end,
      r.requested_at
    from public.member_access_requests r
    join auth.users u on u.id = r.user_id
    where r.status = 'pending'
    order by r.requested_at, r.user_id;
end $$;
revoke all on function public.owner_list_pending_member_access() from public, anon;
grant execute on function public.owner_list_pending_member_access() to authenticated;

create function public.owner_approve_member_access(p_user_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_verified_member();
  if not public.is_site_owner() then raise exception 'owner_required'; end if;
  if p_user_id is null then raise exception 'invalid_member'; end if;
  if p_reason is null or char_length(btrim(p_reason)) not between 1 and 500 then
    raise exception 'action_reason_required';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(716204161);
  perform set_config('family.action_reason', btrim(p_reason), true);
  update public.member_access_requests
  set status = 'approved', approved_at = now(), approved_by = auth.uid()
  where user_id = p_user_id and status = 'pending';
  if not found then raise exception 'member_approval_not_pending'; end if;
  perform set_config('family.action_reason', '', true);
end $$;
revoke all on function public.owner_approve_member_access(uuid, text) from public, anon;
grant execute on function public.owner_approve_member_access(uuid, text) to authenticated;

create trigger member_access_history
after update on public.member_access_requests
for each row execute function public.record_family_history();

create or replace function public.get_management_members()
returns table(user_id uuid, first_name text, last_name text, branch text, email text,
  general_admin boolean, managed_branch text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.can_manage_bookings() then raise exception 'manager_required'; end if;
  return query select u.id, coalesce(p.first_name, ''), coalesce(p.last_name, ''),
    p.branch, u.email::text, exists(select 1 from public.site_owners o where o.user_id = u.id), m.branch
    from auth.users u
    join public.member_access_requests a on a.user_id = u.id and a.status = 'approved'
    left join public.member_profiles p on p.user_id = u.id
    left join public.branch_managers m on m.user_id = u.id
    order by p.last_name nulls last, u.id;
end $$;

create or replace function public.check_branch_manager_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(716204161);
  if tg_table_name = 'branch_managers' then
    perform 1 from public.member_profiles p
      join public.member_access_requests a on a.user_id = p.user_id and a.status = 'approved'
      where p.user_id = new.user_id and p.branch = new.branch
      for update of p;
    if not found then raise exception 'manager_branch_mismatch'; end if;
  elsif new.branch is distinct from old.branch and exists(
    select 1 from public.branch_managers where user_id = new.user_id
  ) then
    raise exception 'remove_manager_before_branch_change';
  end if;
  return new;
end $$;

create or replace function public.set_general_administrator(p_user_id uuid, p_enabled boolean, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare target_email text; has_general_role boolean;
begin
  perform pg_catalog.pg_advisory_xact_lock(716204161);
  perform public.require_verified_member();
  if not public.is_site_owner() then raise exception 'owner_required'; end if;
  if p_enabled is null then raise exception 'invalid_role'; end if;
  if p_reason is null or char_length(btrim(p_reason)) not between 1 and 500 then
    raise exception 'action_reason_required';
  end if;
  select lower(u.email) into target_email
  from auth.users u
  join public.member_access_requests a on a.user_id = u.id and a.status = 'approved'
  where u.id = p_user_id;
  if not found then raise exception 'member_approval_required'; end if;
  select exists(select 1 from public.site_owners where user_id = p_user_id) into has_general_role;
  if has_general_role = p_enabled then raise exception 'role_assignment_changed'; end if;
  perform set_config('family.action_reason', btrim(p_reason), true);
  if p_enabled then
    if (select count(*) from public.site_owners) >= 2 or
      ((select count(*) from (
        select email from public.admin_allowlist
        union select lower(u.email) from public.site_owners o join auth.users u on u.id = o.user_id
      ) slots) >= 2 and not exists(
        select 1 from public.admin_allowlist where email = target_email
      )) then
      raise exception 'administrator_slots_full';
    end if;
    insert into public.admin_allowlist(email) values(target_email) on conflict do nothing;
    insert into public.site_owners(user_id) values(p_user_id);
  else
    if (select count(*) from public.site_owners) <= 1 then
      raise exception 'last_administrator_required';
    end if;
    delete from public.site_owners where user_id = p_user_id;
    delete from public.admin_allowlist where email = target_email;
    update public.member_invitations set cancelled_at = now()
    where email = target_email and role = 'admin' and cancelled_at is null;
  end if;
  perform set_config('family.action_reason', '', true);
end $$;
revoke all on function public.get_management_members() from public, anon;
grant execute on function public.get_management_members() to authenticated;
revoke all on function public.set_general_administrator(uuid, boolean, text) from public, anon;
grant execute on function public.set_general_administrator(uuid, boolean, text) to authenticated;

commit;
