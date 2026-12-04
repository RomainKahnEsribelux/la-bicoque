import { PGlite } from '@electric-sql/pglite'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import assert from 'node:assert/strict'

const admin = '00000000-0000-0000-0000-000000000001'
const member = '00000000-0000-0000-0000-000000000002'
const other = '00000000-0000-0000-0000-000000000003'
const unverified = '00000000-0000-0000-0000-000000000004'

test('house updates enforce verified reads, admin writes, and private proposals', async () => {
  const db = new PGlite()
  try {
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth;
      create table auth.users(id uuid primary key, email_confirmed_at timestamptz);
      insert into auth.users values ('${admin}', now()), ('${member}', now()), ('${other}', now()), ('${unverified}', null);
      create function auth.uid() returns uuid language sql stable as
        $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      grant usage on schema auth to authenticated;
      grant execute on function auth.uid() to authenticated;
      create function public.is_verified_user() returns boolean language sql stable security definer as
        $$ select exists(select 1 from auth.users where id=auth.uid() and email_confirmed_at is not null) $$;
      create function public.is_site_owner() returns boolean language sql stable as
        $$ select auth.uid() = '${admin}'::uuid $$;
    `)
    await db.exec(await readFile(new URL('../../supabase/migrations/20261201100000_house_updates.sql', import.meta.url), 'utf8'))
    async function user(id) { await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [id]) }
    await user(admin)
    await db.exec('set role authenticated')
    await db.exec(`insert into public.house_works(title, body) values ('Toiture', 'Diagnostic')`)
    await user(member)
    assert.equal((await db.query('select * from public.house_works')).rows.length, 1)
    await assert.rejects(db.exec(`insert into public.house_works(title, body) values ('Test', 'Non')`), /row-level security/)
    assert.equal((await db.query(`update public.house_works set body='Non' returning id`)).rows.length, 0)
    await db.exec(`insert into public.assembly_proposals(title, body) values ('Idée', 'Proposition')`)
    await assert.rejects(db.exec(`insert into public.assembly_proposals(title, body) values (' ', 'Proposition')`), /check constraint/)
    await assert.rejects(db.exec(`insert into public.assembly_proposals(author_id,title,body) values ('${other}','Usurpation','Non')`), /row-level security/)
    assert.equal((await db.query('select * from public.assembly_proposals')).rows.length, 1)
    await user(other)
    assert.equal((await db.query('select * from public.assembly_proposals')).rows.length, 0)
    await user(unverified)
    assert.equal((await db.query('select * from public.house_works')).rows.length, 0)
    await assert.rejects(db.exec(`insert into public.assembly_proposals(title,body) values ('Test','Non')`), /row-level security/)
    await user(admin)
    assert.equal((await db.query('select * from public.assembly_proposals')).rows.length, 1)
    await db.exec(`update public.house_works set body='En cours'`)
    assert.equal((await db.query('select body from public.house_works')).rows[0].body, 'En cours')
  } finally { await db.close() }
})

test('small works are public and editable only by admins; ideas stay private to author and admins', async () => {
  const db = new PGlite()
  try {
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth;
      create table auth.users(id uuid primary key, approved boolean);
      insert into auth.users values ('${admin}', true), ('${member}', true), ('${other}', true), ('${unverified}', false);
      create function auth.uid() returns uuid language sql stable as
        $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      grant usage on schema auth to authenticated;
      grant execute on function auth.uid() to authenticated;
      create function public.is_verified_user() returns boolean language sql stable security definer as
        $$ select exists(select 1 from auth.users where id=auth.uid() and approved) $$;
      create function public.is_site_owner() returns boolean language sql stable as
        $$ select auth.uid() = '${admin}'::uuid $$;
      grant execute on function public.is_verified_user(), public.is_site_owner() to anon, authenticated;
    `)
    await db.exec(await readFile(new URL('../../supabase/migrations/20261204110000_small_works.sql', import.meta.url), 'utf8'))
    async function user(id) { await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [id]) }
    await db.exec('set role anon')
    assert.equal((await db.query('select * from public.small_works')).rows.length, 4)
    await assert.rejects(db.exec('select * from public.work_ideas'), /permission denied/)
    await db.exec('reset role')
    await user(member)
    await db.exec('set role authenticated')
    await assert.rejects(db.exec(`insert into public.small_works(title,body) values ('Non','Non')`), /row-level security/)
    assert.equal((await db.query(`delete from public.small_works returning id`)).rows.length, 0)
    await db.exec(`insert into public.work_ideas(body) values ('Une idée')`)
    await assert.rejects(db.exec(`insert into public.work_ideas(author_id,body) values ('${other}','Non')`), /row-level security/)
    await user(other)
    assert.equal((await db.query('select * from public.work_ideas')).rows.length, 0)
    await user(unverified)
    await assert.rejects(db.exec(`insert into public.work_ideas(body) values ('Non')`), /row-level security/)
    await user(admin)
    assert.equal((await db.query('select * from public.work_ideas')).rows.length, 1)
    await db.exec(`insert into public.small_works(title,body) values ('Réel','À vérifier')`)
    assert.equal((await db.query('select * from public.small_works')).rows.length, 5)
  } finally { await db.close() }
})
