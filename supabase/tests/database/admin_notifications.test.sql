-- The notification events for the admin: when one is written, and who can reach the outbox.
-- Everything is rolled back at the end.
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

-- e1 wrote the links, e2 reports and proposes.
insert into auth.users (id, email)
select ('00000000-0000-0000-0000-0000000000' || n)::uuid, 'zz-notify-' || n || '@example.com'
from unnest(array['e1', 'e2']) n;
insert into private.accounts (user_id, role, joined_at, guidelines_accepted_at) values
  ('00000000-0000-0000-0000-0000000000e1', 'member', now(), now()),
  ('00000000-0000-0000-0000-0000000000e2', 'member', now(), now());

insert into public.games (id, slug, name, provider, provider_id, status) values
  ('00000000-0000-0000-0000-0000000000ea', 'notify-listed', 'Notify fixture', 'wikidata', 'Q9926126001', 'approved');
insert into private.links (id, game_id, author_id, url, title, type, language)
select ('00000000-0000-0000-0000-000000000' || n)::uuid, '00000000-0000-0000-0000-0000000000ea',
  '00000000-0000-0000-0000-0000000000e1', 'https://example.com/notify/' || n, 'Notify ' || n, 'article', 'en'
from unnest(array['e01', 'e02', 'e03']) n;

-- Events that are already waiting in this database are none of this test's business.
delete from private.admin_notifications;

select ok((select relrowsecurity from pg_class where oid = 'private.admin_notifications'::regclass),
  'row level security is on for the outbox');
select is_empty(
  $$select r from unnest(array['anon', 'authenticated', 'service_role']) r
    where has_table_privilege(r, 'private.admin_notifications', 'select, insert, update, delete')$$,
  'no client role has a right on the outbox, the worker neither');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000e2","role":"authenticated"}';

-- A creation that is undone. The check inside proves that both events were there before.
select throws_ok($$
  do $do$ begin
    perform public.report_link('00000000-0000-0000-0000-000000000e01', 'broken');
    perform public.submit_game_proposal('00000000-0000-0000-0000-0000000000e2', 'Q9926126002',
      'Undone proposal', 'action', '{}', '{}');
    if (select count(*) from private.admin_notifications) <> 2 then raise exception 'not enqueued'; end if;
    raise exception 'zz undo';
  end $do$
$$, 'P0001', 'zz undo', 'a report and a proposal have their events inside their own transaction');
select is_empty('select 1 from private.admin_notifications', 'a rolled back creation leaves no event');

set local role authenticated;
select results_eq(
  $$select outcome from public.report_link('00000000-0000-0000-0000-000000000e01', 'broken', 'zz note')
    union all select outcome from public.report_link('00000000-0000-0000-0000-000000000e01', 'spam')$$,
  array['reported', 'already_reported'], 'a member reports a link twice');

set local role service_role;
select results_eq(
  $$select submitted from public.submit_game_proposal('00000000-0000-0000-0000-0000000000e2', 'Q9926126003',
      'Proposed fixture', 'action', '{}', '{}')
    union all select submitted from public.submit_game_proposal('00000000-0000-0000-0000-0000000000e2',
      'Q9926126003', 'Proposed fixture', 'action', '{}', '{}')$$,
  array[true, false], 'a game is proposed twice');

reset role;
select results_eq(
  $$select n.kind, n.state, n.attempts, n.due_at <= now() from private.admin_notifications n
    join private.link_reports r on r.id = n.source_id$$,
  $$values ('link_report', 'pending', 0, true)$$, 'the report has one event, due at once');
select results_eq(
  $$select n.kind from private.admin_notifications n join public.games g on g.id = n.source_id
    where g.provider_id = 'Q9926126003'$$,
  array['game_proposal'], 'the proposal has one event');
select results_eq('select count(*)::int from private.admin_notifications', array[2],
  'duplicates added nothing');

-- Items from before the outbox: written without their triggers, then used again.
delete from private.admin_notifications;
set local session_replication_role = replica;
insert into private.link_reports (link_id, reporter_id, reason) values
  ('00000000-0000-0000-0000-000000000e02', '00000000-0000-0000-0000-0000000000e2', 'other');
set local session_replication_role = origin;
select public.report_link('00000000-0000-0000-0000-000000000e02', 'spam');
update private.link_reports set resolved_at = now(), resolution = 'dismissed';
update private.game_proposals set reviewed_at = now();
select is_empty('select 1 from private.admin_notifications',
  'an older item gets no event when it is reported again, resolved or reviewed');

select * from finish();
rollback;
