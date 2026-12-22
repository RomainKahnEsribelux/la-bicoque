begin;

create or replace function public.ensure_member_access_request() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.member_access_requests(user_id, status, requested_at, approved_at)
  values (new.id, case when new.email_confirmed_at is not null then 'approved' else 'pending' end,
    coalesce(new.created_at, now()), new.email_confirmed_at)
  on conflict (user_id) do update
    set status = excluded.status,
      approved_at = case when excluded.status = 'approved'
        then coalesce(public.member_access_requests.approved_at, excluded.approved_at) end,
      approved_by = case when excluded.status = 'approved' then public.member_access_requests.approved_by end
    where public.member_access_requests.status is distinct from excluded.status;
  return new;
end $$;

insert into public.member_access_requests(user_id, status, requested_at, approved_at)
select u.id, case when u.email_confirmed_at is not null then 'approved' else 'pending' end,
  coalesce(u.created_at, now()), u.email_confirmed_at
from auth.users u
on conflict (user_id) do nothing;

update public.member_access_requests r
set status = 'approved', approved_at = coalesce(r.approved_at, u.email_confirmed_at)
from auth.users u
where u.id = r.user_id and u.email_confirmed_at is not null and r.status = 'pending';

update public.member_access_requests r
set status = 'pending', approved_at = null, approved_by = null
from auth.users u
where u.id = r.user_id and u.email_confirmed_at is null and r.status = 'approved';

create or replace function public.is_verified_user()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u
    join public.member_access_requests r on r.user_id = u.id
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null and r.status = 'approved'
  );
$$;

create or replace function public.require_verified_member() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then
    raise exception using errcode = '42501', message = 'not_authenticated';
  end if;
  if not public.is_verified_user() then
    raise exception using errcode = '42501', message = 'verified_email_required';
  end if;
  return uid;
end $$;

create or replace function public.get_my_member_access_status() returns text
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception using errcode = '42501', message = 'not_authenticated'; end if;
  return case when public.is_verified_user() then 'approved' else 'pending' end;
end $$;

revoke execute on function public.owner_approve_member_access(uuid, text) from authenticated;

create function public.owner_list_accounts()
returns table(user_id uuid, email text, first_name text, last_name text, branch text,
  email_confirmed boolean, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_verified_member();
  if not public.is_site_owner() then raise exception 'owner_required'; end if;
  return query
    select u.id, u.email::text,
      coalesce(p.first_name, left(coalesce(u.raw_user_meta_data ->> 'first_name', ''), 80)),
      coalesce(p.last_name, left(coalesce(u.raw_user_meta_data ->> 'last_name', ''), 80)),
      coalesce(p.branch, case when u.raw_user_meta_data ->> 'branch' in ('max-leo', 'gustave', 'helene')
        then u.raw_user_meta_data ->> 'branch' end),
      u.email_confirmed_at is not null, u.created_at
    from auth.users u
    left join public.member_profiles p on p.user_id = u.id
    order by u.created_at desc, u.id;
end $$;
revoke all on function public.owner_list_accounts() from public, anon;
grant execute on function public.owner_list_accounts() to authenticated;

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
    where u.email_confirmed_at is not null
    order by p.last_name nulls last, u.id;
end $$;

commit;
