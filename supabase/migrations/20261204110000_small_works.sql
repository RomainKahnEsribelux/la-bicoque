begin;

create table public.small_works (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  body text not null check (char_length(btrim(body)) between 1 and 500),
  is_example boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.small_works enable row level security;
revoke all on public.small_works from public, anon, authenticated;
grant select on public.small_works to anon, authenticated;
grant insert, update, delete on public.small_works to authenticated;
create policy small_works_read on public.small_works for select to anon, authenticated using (true);
create policy small_works_insert on public.small_works for insert to authenticated
  with check ((select public.is_verified_user()) and (select public.is_site_owner()));
create policy small_works_update on public.small_works for update to authenticated
  using ((select public.is_verified_user()) and (select public.is_site_owner()))
  with check ((select public.is_verified_user()) and (select public.is_site_owner()));
create policy small_works_delete on public.small_works for delete to authenticated
  using ((select public.is_verified_user()) and (select public.is_site_owner()));

insert into public.small_works (title, body, is_example) values
  ('Ranger les outils', 'Remettre un peu d’ordre dans le local de bricolage.', true),
  ('Préparer le jardin', 'Nettoyer et ranger le mobilier de jardin.', true),
  ('Faire le tri des jeux', 'Vérifier que les jeux sont complets et les ranger.', true),
  ('Soigner les abords', 'Ramasser les petites branches dans le jardin.', true);

create table public.work_ideas (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references auth.users(id),
  body text not null check (char_length(btrim(body)) between 1 and 5000),
  created_at timestamptz not null default now()
);
alter table public.work_ideas enable row level security;
revoke all on public.work_ideas from public, anon, authenticated;
grant select, insert on public.work_ideas to authenticated;
create policy work_ideas_read on public.work_ideas for select to authenticated
  using ((select public.is_verified_user()) and
    (author_id = (select auth.uid()) or (select public.is_site_owner())));
create policy work_ideas_insert on public.work_ideas for insert to authenticated
  with check ((select public.is_verified_user()) and author_id = (select auth.uid()));

commit;
