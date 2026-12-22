-- Access matrix from CLAUDE.md, checked against the migrations in a local database:
--
--   entry                 | anon | reader | superadmin
--   draft                 |  —   |   —    |     ✓
--   published + private   |  —   |   ✓    |     ✓
--   published + public    |  ✓   |   ✓    |     ✓
--
-- for entries, a detail table, entry_images and Storage, plus the writes only superadmins may do.
-- Run with `bun run db:test` (Supabase local started). Everything happens in one transaction
-- that is rolled back at the end, so no data is left behind.
begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(38);

-- =========================================
-- FIXTURES (as postgres, which bypasses RLS)
-- =========================================
-- Users: the on_auth_user_created trigger gives each one a 'reader' profile.
insert into auth.users (id, email, aud, role)
values
  ('00000000-0000-4000-8000-0000000000a1', 'reader@rls.test', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-0000000000a2', 'admin@rls.test', 'authenticated', 'authenticated');

update profiles set role = 'superadmin' where id = '00000000-0000-4000-8000-0000000000a2';

-- One entry per combination of status and visibility.
insert into entries (id, type, slug, title, status, visibility, published_at)
values
  ('00000000-0000-4000-8000-00000000e001', 'montaje_moscas', 'rls-draft-private', 'Borrador privado', 'draft', 'private', null),
  ('00000000-0000-4000-8000-00000000e002', 'montaje_moscas', 'rls-draft-public', 'Borrador público', 'draft', 'public', null),
  ('00000000-0000-4000-8000-00000000e003', 'montaje_moscas', 'rls-published-private', 'Publicada privada', 'published', 'private', now()),
  ('00000000-0000-4000-8000-00000000e004', 'montaje_moscas', 'rls-published-public', 'Publicada pública', 'published', 'public', now());

insert into fly_tyings (entry_id, fly_name)
select id, 'Mosca ' || slug from entries where slug like 'rls-%';

insert into entry_images (entry_id, path, position)
select id, id || '/foto.jpg', 0 from entries where slug like 'rls-%';

insert into storage.objects (bucket_id, name)
select 'entry-images', id || '/foto.jpg' from entries where slug like 'rls-%';

-- Runs a statement as the current role and returns how many rows it touched.
-- RLS does not raise on a blocked update or delete: it just affects zero rows.
create schema rls_test;
grant usage on schema rls_test to anon, authenticated;
create function rls_test.rows_affected(statement text) returns int
language plpgsql as $$
declare
  n int;
begin
  execute statement;
  get diagnostics n = row_count;
  return n;
end;
$$;
grant execute on function rls_test.rows_affected(text) to anon, authenticated;

-- =========================================
-- ANON (no session, publishable key)
-- =========================================
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select results_eq(
  $$ select slug from entries where slug like 'rls-%' order by slug $$,
  $$ values ('rls-published-public') $$,
  'anon: only reads published + public entries'
);
select results_eq(
  $$ select e.slug from fly_tyings f join entries e on e.id = f.entry_id order by 1 $$,
  $$ values ('rls-published-public') $$,
  'anon: detail rows follow their entry'
);
select results_eq(
  $$ select path from entry_images order by 1 $$,
  $$ values ('00000000-0000-4000-8000-00000000e004/foto.jpg') $$,
  'anon: entry_images follow their entry'
);
select results_eq(
  $$ select name from storage.objects where bucket_id = 'entry-images' order by 1 $$,
  $$ values ('00000000-0000-4000-8000-00000000e004/foto.jpg') $$,
  'anon: Storage photos follow their entry'
);
select is_empty($$ select id from profiles $$, 'anon: reads no profiles');

select throws_ok(
  $$ insert into entries (type, slug, title) values ('montaje_moscas', 'rls-anon', 'x') $$,
  '42501', null, 'anon: cannot create entries'
);
select is(
  rls_test.rows_affected($$ update entries set title = 'hacked' where slug like 'rls-%' $$),
  0, 'anon: cannot update entries'
);
select is(
  rls_test.rows_affected($$ delete from entries where slug like 'rls-%' $$),
  0, 'anon: cannot delete entries'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('entry-images', '00000000-0000-4000-8000-00000000e004/anon.jpg') $$,
  '42501', null, 'anon: cannot upload photos'
);

reset role;

-- =========================================
-- READER (signed in, role 'reader')
-- =========================================
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated","aal":"aal1"}',
  true
);
set local role authenticated;

select results_eq(
  $$ select slug from entries where slug like 'rls-%' order by slug $$,
  $$ values ('rls-published-private'), ('rls-published-public') $$,
  'reader: reads every published entry, no drafts'
);
select results_eq(
  $$ select e.slug from fly_tyings f join entries e on e.id = f.entry_id order by 1 $$,
  $$ values ('rls-published-private'), ('rls-published-public') $$,
  'reader: detail rows follow their entry'
);
select results_eq(
  $$ select path from entry_images order by 1 $$,
  $$ values ('00000000-0000-4000-8000-00000000e003/foto.jpg'),
            ('00000000-0000-4000-8000-00000000e004/foto.jpg') $$,
  'reader: entry_images follow their entry'
);
select results_eq(
  $$ select name from storage.objects where bucket_id = 'entry-images' order by 1 $$,
  $$ values ('00000000-0000-4000-8000-00000000e003/foto.jpg'),
            ('00000000-0000-4000-8000-00000000e004/foto.jpg') $$,
  'reader: Storage photos follow their entry'
);
select results_eq(
  $$ select id::text, role::text from profiles $$,
  $$ values ('00000000-0000-4000-8000-0000000000a1', 'reader') $$,
  'reader: reads only their own profile'
);
select is_empty($$ select * from admin_user_stats() $$, 'reader: gets no user stats');

-- Writes
select throws_ok(
  $$ insert into entries (type, slug, title) values ('montaje_moscas', 'rls-reader', 'x') $$,
  '42501', null, 'reader: cannot create entries'
);
select is(
  rls_test.rows_affected($$ update entries set title = 'hacked' where slug like 'rls-%' $$),
  0, 'reader: cannot update entries'
);
select is(
  rls_test.rows_affected($$ update entries set status = 'published' where slug like 'rls-draft%' $$),
  0, 'reader: cannot publish drafts'
);
select is(
  rls_test.rows_affected($$ delete from entries where slug like 'rls-%' $$),
  0, 'reader: cannot delete entries'
);
select throws_ok(
  $$ insert into fly_tyings (entry_id, fly_name)
     values ('00000000-0000-4000-8000-00000000e004', 'x') $$,
  '42501', null, 'reader: cannot write detail tables'
);
select is(
  rls_test.rows_affected($$ update fly_tyings set fly_name = 'hacked' $$),
  0, 'reader: cannot update detail tables'
);
select throws_ok(
  $$ insert into entry_images (entry_id, path)
     values ('00000000-0000-4000-8000-00000000e004', 'x/y.jpg') $$,
  '42501', null, 'reader: cannot add entry_images'
);
select is(
  rls_test.rows_affected($$ delete from entry_images $$),
  0, 'reader: cannot delete entry_images'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('entry-images', '00000000-0000-4000-8000-00000000e004/reader.jpg') $$,
  '42501', null, 'reader: cannot upload photos'
);
select set_config('storage.allow_delete_query', 'true', true);
select is(
  rls_test.rows_affected($$ delete from storage.objects where bucket_id = 'entry-images' $$),
  0, 'reader: cannot delete photos'
);

-- Roles: nobody can promote themselves (profiles has no update or insert policy).
select is(
  rls_test.rows_affected($$ update profiles set role = 'superadmin' $$),
  0, 'reader: cannot change their own role'
);
select throws_ok(
  $$ insert into profiles (id, role) values (gen_random_uuid(), 'superadmin') $$,
  '42501', null, 'reader: cannot create a superadmin profile'
);

reset role;

select is(
  (select role::text from profiles where id = '00000000-0000-4000-8000-0000000000a1'),
  'reader', 'reader: role is unchanged after the attempts'
);
select is(
  (select count(*)::int from entries where slug like 'rls-%' and title = 'hacked'),
  0, 'no entry was changed by anon or the reader'
);

-- =========================================
-- SUPERADMIN (aal2: the second factor is verified)
-- =========================================
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-0000000000a2","role":"authenticated","aal":"aal2"}',
  true
);
set local role authenticated;

select results_eq(
  $$ select slug from entries where slug like 'rls-%' order by slug $$,
  $$ values ('rls-draft-private'), ('rls-draft-public'),
            ('rls-published-private'), ('rls-published-public') $$,
  'superadmin: reads every entry, drafts included'
);
select is(
  (select count(*)::int from fly_tyings f join entries e on e.id = f.entry_id where e.slug like 'rls-%'),
  4, 'superadmin: reads every detail row'
);
select is(
  (select count(*)::int from storage.objects where bucket_id = 'entry-images' and name like '00000000-0000-4000-8000-00000000e00%'),
  4, 'superadmin: reads every photo'
);
select isnt_empty($$ select * from admin_user_stats() $$, 'superadmin: gets user stats');

select lives_ok(
  $$ insert into entries (id, type, slug, title)
     values ('00000000-0000-4000-8000-00000000e005', 'montaje_moscas', 'rls-admin', 'Nueva') $$,
  'superadmin: creates entries'
);
select lives_ok(
  $$ insert into fly_tyings (entry_id, fly_name) values ('00000000-0000-4000-8000-00000000e005', 'x') $$,
  'superadmin: writes detail tables'
);
select is(
  rls_test.rows_affected($$ update entries set title = 'Editada' where slug = 'rls-draft-private' $$),
  1, 'superadmin: updates entries'
);
select lives_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('entry-images', '00000000-0000-4000-8000-00000000e005/nueva.jpg') $$,
  'superadmin: uploads photos'
);
select is(
  rls_test.rows_affected($$ delete from entries where slug = 'rls-admin' $$),
  1, 'superadmin: deletes entries'
);

reset role;

select * from finish();
rollback;
