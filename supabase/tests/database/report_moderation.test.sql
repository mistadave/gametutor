-- How the admin decides about reports, and how a removal settles them. Everything is rolled back at the end.
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

-- e1 wrote the links, e2 and e3 report, e4 is the admin, e5 is a suspended admin.
insert into auth.users (id, email)
select ('00000000-0000-0000-0000-0000000000' || n)::uuid, 'zz-moderate-' || n || '@example.com'
from unnest(array['e1', 'e2', 'e3', 'e4', 'e5']) n;
insert into private.accounts (user_id, role, joined_at, guidelines_accepted_at, suspended_at, suspension_reason) values
  ('00000000-0000-0000-0000-0000000000e1', 'member', now(), now(), null, null),
  ('00000000-0000-0000-0000-0000000000e2', 'member', now(), now(), null, null),
  ('00000000-0000-0000-0000-0000000000e3', 'member', now(), now(), null, null),
  ('00000000-0000-0000-0000-0000000000e4', 'admin', now(), now(), null, null),
  ('00000000-0000-0000-0000-0000000000e5', 'admin', now(), now(), now(), 'Test suspension');

insert into public.games (id, slug, name, provider, provider_id, status) values
  ('00000000-0000-0000-0000-0000000000ea', 'moderate-listed', 'Moderated fixture', 'wikidata', 'Q9926124001', 'approved');
insert into private.links (id, game_id, author_id, url, title, type, language)
select ('00000000-0000-0000-0000-000000000' || n)::uuid, '00000000-0000-0000-0000-0000000000ea',
  '00000000-0000-0000-0000-0000000000e1', 'https://example.com/moderate/' || n, 'Moderate ' || n, 'article', 'en'
from unnest(array['e01', 'e02', 'e03']) n;

-- Report d<n> of link e0<link> by the member e<member>.
insert into private.link_reports (id, link_id, reporter_id, reason)
select ('00000000-0000-0000-0000-000000000' || n)::uuid, ('00000000-0000-0000-0000-000000000' || link)::uuid,
  ('00000000-0000-0000-0000-0000000000' || member)::uuid, 'spam'
from (values ('d01', 'e01', 'e2'), ('d02', 'e01', 'e3'), ('d03', 'e02', 'e2'), ('d04', 'e02', 'e3'),
  ('d05', 'e03', 'e2')) t(n, link, member);

-- Readable by the signed-in roles below without rights on the private tables.
create function pg_temp.report(n text) returns text language sql security definer as $$
  select concat_ws(' ', coalesce(resolution, 'open'), right(resolver_id::text, 2))
  from private.link_reports where id = ('00000000-0000-0000-0000-000000000' || n)::uuid
$$;
create function pg_temp.audits() returns int language sql security definer as $$
  select count(*)::int from private.link_moderation_audit where game_slug = 'moderate-listed'
$$;
create function pg_temp.resolve(n text, action text, reason text default null) returns text language sql as $$
  select public.admin_resolve_link_report(('00000000-0000-0000-0000-000000000' || n)::uuid, action, reason)
$$;
grant execute on function pg_temp.report(text), pg_temp.audits(), pg_temp.resolve(text, text, text)
  to anon, authenticated;

set local role anon;
select throws_ok($$select pg_temp.resolve('d01', 'dismiss')$$, '42501', null, 'a visitor cannot decide');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000e2","role":"authenticated"}';
select throws_ok($$select pg_temp.resolve('d01', 'dismiss')$$, '42501', 'not_allowed', 'a member cannot decide');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000e5","role":"authenticated"}';
select throws_ok($$select pg_temp.resolve('d01', 'remove', 'Spam')$$, '42501', 'not_allowed',
  'a suspended admin cannot decide');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000e4","role":"authenticated"}';
select throws_ok($$select pg_temp.resolve('d01', 'delete')$$, '22023', 'invalid_action', 'there are two actions');
select is(pg_temp.resolve('d01', 'dismiss'), 'dismissed', 'the admin dismisses a report');
select is(pg_temp.report('d01') || ', ' || pg_temp.report('d02'), 'dismissed e4, open',
  'only the chosen report is closed, by the admin');
select ok(exists (select 1 from public.game_links('moderate-listed')
  where id = '00000000-0000-0000-0000-000000000e01' and removed_at is null), 'the dismissed link stays listed');
select is(pg_temp.resolve('d01', 'remove', 'Spam'), 'already_handled', 'a dismissed report cannot remove the link');
select is(pg_temp.resolve('d99', 'dismiss'), 'already_handled', 'an unknown report is handled already');

select throws_ok($$select pg_temp.resolve('d03', 'remove', '   ')$$, '23514', 'invalid_reason',
  'a removal needs a reason');
select is(pg_temp.report('d03') || ', ' || pg_temp.audits(), 'open, 0',
  'a refused removal changes neither the report nor the audit');
select is(pg_temp.resolve('d03', 'remove', ' Only   advertising '), 'removed', 'the admin removes a reported link');
select is(pg_temp.report('d03') || ', ' || pg_temp.report('d04') || ', ' || pg_temp.report('d05'),
  'removed e4, removed e4, open', 'every open report of this link is settled, and no other');
select is(pg_temp.audits(), 1, 'the removal is audited once');
select is(pg_temp.resolve('d04', 'dismiss'), 'already_handled', 'a settled report cannot be dismissed');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}';
select results_eq($$select removal_reason from public.my_links() where title = 'Moderate e02'$$,
  array['Only advertising'], 'the author sees the reason');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000e4","role":"authenticated"}';
select lives_ok($$select public.admin_remove_link('00000000-0000-0000-0000-000000000e01', 'Off topic')$$,
  'the admin removes a link on the page of its game');
select is(pg_temp.report('d01') || ', ' || pg_temp.report('d02'), 'dismissed e4, removed e4',
  'that settles the open reports and keeps the dismissed one');

select public.admin_restore_link('00000000-0000-0000-0000-000000000e02');
select is(pg_temp.report('d03') || ', ' || pg_temp.report('d04'), 'removed e4, removed e4',
  'a restored link keeps its reports settled');
select is_empty($$select 1 from public.admin_open_link_reports()
  where game_name = 'Moderated fixture' and link_title <> 'Moderate e03'$$, 'the queue keeps the untouched report only');

select * from finish();
rollback;
