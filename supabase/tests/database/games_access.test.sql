-- Who can read and write games. The browser talks to the Data API with a public key,
-- so these rules are the only protection the data has.
-- Everything, fixtures included, is rolled back at the end.
begin;
create extension if not exists pgtap with schema extensions;
select plan(25);

insert into public.games (slug, name, provider, provider_id, status)
values
  ('zz-proposed', 'zz proposed', 'wikidata', 'Q900000001', 'proposed'),
  ('zz-approved', 'zz approved', 'wikidata', 'Q900000002', 'approved'),
  ('zz-rejected', 'zz rejected', 'wikidata', 'Q900000003', 'rejected');

-- The table itself

select ok(
  (select relrowsecurity from pg_class where oid = 'public.games'::regclass),
  'row level security is on'
);
select table_privs_are('public', 'games', 'anon', array['SELECT'], 'anon may only select');
select table_privs_are('public', 'games', 'authenticated', array['SELECT'], 'authenticated may only select');
select is_empty(
  $$select grantee, column_name, privilege_type from information_schema.column_privileges
    where table_schema = 'public' and table_name = 'games'
      and grantee in ('anon', 'authenticated', 'PUBLIC') and privilege_type <> 'SELECT'$$,
  'no single column is writable by a visitor or a signed-in user'
);

-- A visitor without an account

set local role anon;

select results_eq(
  $$select slug from public.games where slug like 'zz-%' order by slug$$,
  array['zz-approved'],
  'anon sees approved games only'
);
select throws_ok(
  $$insert into public.games (slug, name, provider, provider_id, status)
    values ('zz-anon', 'zz anon', 'wikidata', 'Q900000004', 'approved')$$,
  '42501', null, 'anon cannot add a game'
);
select throws_ok(
  $$update public.games set name = 'zz changed' where slug = 'zz-approved'$$,
  '42501', null, 'anon cannot change a game'
);
select throws_ok(
  $$delete from public.games where slug = 'zz-approved'$$,
  '42501', null, 'anon cannot delete a game'
);

-- A signed-in user

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}';

select results_eq(
  $$select slug from public.games where slug like 'zz-%' order by slug$$,
  array['zz-approved'],
  'authenticated sees approved games only'
);
select throws_ok(
  $$insert into public.games (slug, name, provider, provider_id, status)
    values ('zz-user', 'zz user', 'wikidata', 'Q900000005', 'approved')$$,
  '42501', null, 'authenticated cannot add a game'
);
select throws_ok(
  $$update public.games set name = 'zz changed' where slug = 'zz-approved'$$,
  '42501', null, 'authenticated cannot change a game'
);
select throws_ok(
  $$delete from public.games where slug = 'zz-approved'$$,
  '42501', null, 'authenticated cannot delete a game'
);

reset role;

-- Which values the table accepts. Each row breaks one rule only.

select throws_ok(
  $$insert into public.games (slug, name, provider, provider_id)
    values ('zz-same-source', 'zz same source', 'wikidata', 'Q900000002')$$,
  '23505', null, 'the same provider and provider ID cannot be stored twice'
);
select lives_ok(
  $$insert into public.games (slug, name, provider, provider_id)
    values ('zz-twin-a', 'zz twin', 'wikidata', 'Q900000010'),
           ('zz-twin-b', 'zz twin', 'wikidata', 'Q900000011')$$,
  'two games may have the same name'
);
select throws_ok(
  $$insert into public.games (slug, name, provider, provider_id)
    values ('Bad Slug', 'zz bad slug', 'wikidata', 'Q900000012')$$,
  '23514', null, 'a slug with capitals and spaces is refused'
);
select throws_ok(
  $$insert into public.games (slug, name, provider, provider_id)
    values ('zz-no-q', 'zz no q', 'wikidata', '900000013')$$,
  '23514', null, 'a Wikidata ID without the letter Q is refused'
);
select throws_ok(
  $$insert into public.games (slug, name, provider, provider_id)
    values ('zz-blank', '   ', 'wikidata', 'Q900000014')$$,
  '23514', null, 'a name of blanks is refused'
);
select throws_ok(
  $$insert into public.games (slug, name, provider, provider_id)
    values ('zz-tabs', E'\t\t', 'wikidata', 'Q900000018')$$,
  '23514', null, 'a name of tabs only is refused'
);
select throws_ok(
  $$insert into public.games (slug, name, provider, provider_id)
    values ('zz-newlines', E'\n\r\n', 'wikidata', 'Q900000019')$$,
  '23514', null, 'a name of line breaks only is refused'
);
select throws_ok(
  $$insert into public.games (slug, name, provider, provider_id)
    values ('zz-long', repeat('é', 201), 'wikidata', 'Q900000015')$$,
  '23514', null, 'a name of 201 characters is refused'
);
select lives_ok(
  $$insert into public.games (slug, name, provider, provider_id)
    values ('zz-multibyte', repeat('é', 200), 'wikidata', 'Q900000016')$$,
  'a name of 200 letters é is accepted: characters are counted, not bytes'
);
select throws_ok(
  $$insert into public.games (slug, name, main_genre, extra_genres, provider, provider_id)
    values ('zz-genre', 'zz genre', 'rpg', '{action,rpg}', 'wikidata', 'Q900000017')$$,
  '23514', null, 'an extra genre equal to the main genre is refused'
);
select throws_ok(
  $$insert into public.games (slug, name, extra_genres, provider, provider_id)
    values ('zz-null-genre', 'zz null genre', '{null}', 'wikidata', 'Q900000020')$$,
  '23514', null, 'an empty element among the extra genres is refused'
);
select throws_ok(
  $$insert into public.games (slug, name, platforms, provider, provider_id)
    values ('zz-null-platform', 'zz null platform', '{pc,null}', 'wikidata', 'Q900000021')$$,
  '23514', null, 'an empty element among the platforms is refused'
);
-- The visitor tests above only mean something if the hidden rows exist.
select results_eq(
  $$select status::text from public.games
    where slug in ('zz-proposed', 'zz-approved', 'zz-rejected') order by slug$$,
  array['approved', 'proposed', 'rejected'],
  'one fixture exists for each status and none was changed'
);

select * from finish();
rollback;
