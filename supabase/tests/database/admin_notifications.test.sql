-- The notification events for the admin: when one is written, how a worker takes and finishes it, and
-- who can reach the outbox.
-- Everything is rolled back at the end.
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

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

-- Delivery. e11 has waited longer than e12, e13 is not due yet.
select results_eq(
  $$select r::text from unnest(array['anon', 'authenticated', 'service_role']) r,
      unnest(array['public.claim_admin_notifications(integer)',
        'public.finish_admin_notification(uuid, uuid, text, integer)']) f
    where has_function_privilege(r, f, 'execute')$$,
  array['service_role', 'service_role'], 'only the worker can claim and finish');

insert into private.admin_notifications (id, kind, source_id, due_at)
select ('00000000-0000-0000-0000-000000000' || n)::uuid, kind, gen_random_uuid(), now() + wait
from (values ('e11', 'link_report', interval '-2 minutes'), ('e12', 'game_proposal', interval '-1 minute'),
  ('e13', 'link_report', interval '1 hour')) t(n, kind, wait);

-- What the two workers were given. b is the claim of e11 after its lease ran out.
create temporary table a (id uuid, claim_id uuid, kind text, attempt integer);
create temporary table b (like a);
grant all on a, b to service_role;

set local role service_role;
insert into a select * from public.claim_admin_notifications(1);
select results_eq('select id::text, kind, attempt from a',
  $$values ('00000000-0000-0000-0000-000000000e11', 'link_report', 1)$$,
  'a claim takes as many as asked, the longest due first');
insert into a select * from public.claim_admin_notifications(10);
select results_eq('select right(id::text, 3) from a order by 1', array['e11', 'e12'],
  'another claim gets neither the leased event nor the one due later');
select ok(not public.finish_admin_notification(id, gen_random_uuid(), 'delivered'), 'a wrong claim cannot finish')
  from a where right(id::text, 3) = 'e11';

reset role;
update private.admin_notifications set claimed_until = now() where right(id::text, 3) = 'e11';
set local role service_role;
select ok(not public.finish_admin_notification(id, claim_id, 'delivered'), 'an expired claim cannot finish')
  from a where right(id::text, 3) = 'e11';
insert into b select * from public.claim_admin_notifications(10);
select results_eq(
  'select right(b.id::text, 3), b.claim_id <> a.claim_id, b.attempt from b join a using (id)',
  $$values ('e11', true, 2)$$, 'an expired lease is claimed again under a new claim');
select ok(not public.finish_admin_notification(id, claim_id, 'delivered'), 'the earlier claim stays refused')
  from a where right(id::text, 3) = 'e11';
select throws_ok($$select public.finish_admin_notification(id, claim_id, 'done') from b$$,
  '22023', 'invalid_result', 'an unknown result is refused');
select ok(public.finish_admin_notification(id, claim_id, 'retry', 120), 'the current claim asks for a retry')
  from b;

reset role;
select results_eq(
  $$select state, due_at = now() + interval '120 seconds', claim_id is null
    from private.admin_notifications where right(id::text, 3) = 'e11'$$,
  $$values ('retry', true, true)$$, 'the retry waits for the given time, without a lease');
set local role service_role;
select is_empty('select 1 from public.claim_admin_notifications(10)', 'a retry is not claimed before it is due');

reset role;
update private.admin_notifications set due_at = now() where right(id::text, 3) = 'e11';
set local role service_role;
delete from b;
insert into b select * from public.claim_admin_notifications(10);
select results_eq(
  $$select public.finish_admin_notification(id, claim_id, 'delivered') from b
    union all select public.finish_admin_notification(id, claim_id, 'failed') from a
      where right(id::text, 3) = 'e12'$$,
  array[true, true], 'a due retry is delivered, and another event fails');

reset role;
update private.admin_notifications set due_at = now() - interval '1 hour' where right(id::text, 3) <> 'e13';
set local role service_role;
select is_empty('select 1 from public.claim_admin_notifications(10)', 'delivered and failed events are final');

reset role;
insert into private.admin_notifications (kind, source_id)
  select 'link_report', gen_random_uuid() from generate_series(1, 25);
set local role service_role;
select results_eq('select count(*)::int from public.claim_admin_notifications(1000)', array[20],
  'one claim takes at most 20 events');

select * from finish();
rollback;
