begin;

create table public.house_works (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  body text not null check (char_length(btrim(body)) between 1 and 5000),
  updated_at timestamptz not null default now()
);

alter table public.house_works enable row level security;
revoke all on public.house_works from public, anon, authenticated;
grant select, insert, update on public.house_works to authenticated;
create policy house_works_read_verified on public.house_works for select to authenticated
  using ((select public.is_verified_user()));
create policy house_works_insert_admin on public.house_works for insert to authenticated
  with check ((select public.is_verified_user()) and (select public.is_site_owner()));
create policy house_works_update_admin on public.house_works for update to authenticated
  using ((select public.is_verified_user()) and (select public.is_site_owner()))
  with check ((select public.is_verified_user()) and (select public.is_site_owner()));

create table public.assembly_proposals (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references auth.users(id),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  body text not null check (char_length(btrim(body)) between 1 and 5000),
  created_at timestamptz not null default now()
);

alter table public.assembly_proposals enable row level security;
revoke all on public.assembly_proposals from public, anon, authenticated;
grant select, insert on public.assembly_proposals to authenticated;
create policy assembly_proposals_read on public.assembly_proposals for select to authenticated
  using ((select public.is_verified_user()) and
    (author_id = (select auth.uid()) or (select public.is_site_owner())));
create policy assembly_proposals_insert on public.assembly_proposals for insert to authenticated
  with check ((select public.is_verified_user()) and author_id = (select auth.uid()));

commit;
