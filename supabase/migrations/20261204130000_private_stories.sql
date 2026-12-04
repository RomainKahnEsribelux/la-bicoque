begin;

alter table public.family_articles
  add column is_public boolean not null default true;

drop policy family_articles_read_published_public on public.family_articles;
create policy family_articles_read_published_public
  on public.family_articles for select to anon, authenticated
  using (published_at is not null and is_public);

commit;
