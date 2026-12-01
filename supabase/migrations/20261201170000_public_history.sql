begin;

grant select on public.family_articles to anon;

create policy family_articles_read_published_public
  on public.family_articles for select to anon
  using (published_at is not null);

commit;
