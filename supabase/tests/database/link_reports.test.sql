-- Who can report a tutorial link and who can read the reports. Everything is rolled back at the end.
begin;
create extension if not exists pgtap with schema extensions;
select plan(23);

-- f1 wrote the links, f2 reports, f3 is the admin, f4 is suspended, f5 has not joined.
insert into auth.users (id, email)
select ('00000000-0000-0000-0000-0000000000' || n)::uuid, 'zz-report-' || n || '@example.com'
from unnest(array['f1', 'f2', 'f3', 'f4', 'f5']) n;
insert into private.accounts (user_id, role, joined_at, guidelines_accepted_at, suspended_at, suspension_reason) values
  ('00000000-0000-0000-0000-0000000000f1', 'member', now(), now(), null, null),
  ('00000000-0000-0000-0000-0000000000f2', 'member', now(), now(), null, null),
  ('00000000-0000-0000-0000-0000000000f3', 'admin', now(), now(), null, null),
  ('00000000-0000-0000-0000-0000000000f4', 'member', now(), now(), now(), 'Test suspension');

insert into public.games (id, slug, name, provider, provider_id, status) values
  ('00000000-0000-0000-0000-0000000000fa', 'report-listed', 'Listed fixture', 'wikidata', 'Q9926123001', 'approved'),
  ('00000000-0000-0000-0000-0000000000fb', 'report-pending', 'Pending fixture', 'wikidata', 'Q9926123002', 'proposed');
insert into private.links (id, game_id, author_id, url, title, type, language, removed_at, removal_reason)
select ('00000000-0000-0000-0000-000000000' || n)::uuid, ('00000000-0000-0000-0000-0000000000' || game)::uuid,
  '00000000-0000-0000-0000-0000000000f1', 'https://example.com/report/' || n, 'Report ' || n, 'article', 'en',
  removed, case when removed is not null then 'zz removed' end
from (values ('f01', 'fa', null::timestamptz), ('f02', 'fa', null), ('f03', 'fa', now()), ('f04', 'fb', null))
  t(n, game, removed);

select ok((select relrowsecurity from pg_class where oid = 'private.link_reports'::regclass),
  'row level security is on for the reports');
select table_privs_are('private', 'link_reports', 'anon', array[]::text[], 'anon has no right on reports');
select table_privs_are('private', 'link_reports', 'authenticated', array[]::text[], 'members have no right on reports');
select enum_has_labels('public', 'report_reason',
  array['broken', 'wrong_game', 'spam', 'breaks_guidelines', 'other'], 'there are five reasons');

set local role anon;
select throws_ok($$select * from public.report_link('00000000-0000-0000-0000-000000000f01', 'broken')$$,
  '42501', null, 'a visitor cannot report');
select throws_ok($$select * from public.admin_open_link_reports()$$, '42501', null, 'a visitor cannot read reports');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000f4","role":"authenticated"}';
select throws_ok($$select * from public.report_link('00000000-0000-0000-0000-000000000f01', 'broken')$$,
  '42501', 'not_allowed', 'a suspended member cannot report');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000f5","role":"authenticated"}';
select throws_ok($$select * from public.report_link('00000000-0000-0000-0000-000000000f01', 'broken')$$,
  '42501', 'not_allowed', 'a person who has not joined cannot report');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000f2","role":"authenticated"}';
select throws_ok($$select * from public.report_link('00000000-0000-0000-0000-000000000f03', 'spam')$$,
  'P0001', 'link_removed', 'a removed link cannot be reported');
select throws_ok($$select * from public.report_link('00000000-0000-0000-0000-000000000f04', 'spam')$$,
  'P0001', 'no_such_link', 'a link of a game that is not approved cannot be reported');
select throws_ok($$select * from public.report_link('00000000-0000-0000-0000-000000000f99', 'spam')$$,
  'P0001', 'no_such_link', 'an unknown link cannot be reported');
select throws_ok($$select * from public.report_link('00000000-0000-0000-0000-000000000f01', 'other', repeat('x', 501))$$,
  '23514', null, 'a note has at most 500 characters');
select results_eq(
  $$select outcome from public.report_link('00000000-0000-0000-0000-000000000f01', 'broken', E' \t\r\n ')$$,
  array['reported'], 'a member reports with a blank note');
select results_eq(
  $$select outcome from public.report_link('00000000-0000-0000-0000-000000000f01', 'spam', 'again')$$,
  array['already_reported'], 'a second open report of the same link is not stored');
select results_eq(
  $$select outcome from public.report_link('00000000-0000-0000-0000-000000000f02', 'wrong_game', '  ' || repeat('x', 500) || '  ')$$,
  array['reported'], 'a note of 500 characters passes after trimming');
select throws_ok($$select * from public.admin_open_link_reports()$$,
  '42501', 'not_allowed', 'a member cannot read reports');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000f3","role":"authenticated"}';
select results_eq(
  $$select link_title, game_name, reason, note from public.admin_open_link_reports()
    where game_name = 'Listed fixture' order by link_title$$,
  $$values ('Report f01', 'Listed fixture', 'broken'::public.report_reason, null::text),
           ('Report f02', 'Listed fixture', 'wrong_game'::public.report_reason, repeat('x', 500))$$,
  'the admin reads each open report once, a blank note as none');

reset role;
select throws_ok(
  $$insert into private.link_reports (link_id, reporter_id, reason)
    values ('00000000-0000-0000-0000-000000000f01', '00000000-0000-0000-0000-0000000000f2', 'other')$$,
  '23505', null, 'the table allows one open report per member and link');

update private.link_reports set resolved_at = now(), resolution = 'dismissed'
  where link_id = '00000000-0000-0000-0000-000000000f01';
set local role authenticated;
select is_empty($$select 1 from public.admin_open_link_reports() where link_title = 'Report f01'$$,
  'a resolved report leaves the queue');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000f2","role":"authenticated"}';
select results_eq(
  $$select outcome from public.report_link('00000000-0000-0000-0000-000000000f01', 'breaks_guidelines')$$,
  array['reported'], 'after a resolved report the member can report the link again');

reset role;
delete from auth.users where id = '00000000-0000-0000-0000-0000000000f2';
select results_eq(
  $$select count(*)::int, count(reporter_id)::int from private.link_reports
    where link_id in ('00000000-0000-0000-0000-000000000f01', '00000000-0000-0000-0000-000000000f02')$$,
  $$values (3, 0)$$, 'reports stay without their reporter when the account is deleted');
delete from private.links where id = '00000000-0000-0000-0000-000000000f01';
select is_empty($$select 1 from private.link_reports where link_id = '00000000-0000-0000-0000-000000000f01'$$,
  'reports go with a deleted link');
select ok(not has_function_privilege('service_role', 'public.report_link(uuid, public.report_reason, text)', 'execute'),
  'the service role cannot report for a member');

select * from finish();
rollback;
