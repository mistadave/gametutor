begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

insert into auth.users (id, email)
select ('00000000-0000-0000-0000-0000000000' || n)::uuid, 'zz-review-' || n || '@example.com'
from unnest(array['e1', 'e2', 'e3', 'e4']) n;

insert into private.accounts (user_id, role, joined_at) values
  ('00000000-0000-0000-0000-0000000000e1', 'member', now()),
  ('00000000-0000-0000-0000-0000000000e2', 'admin', now()),
  ('00000000-0000-0000-0000-0000000000e3', 'member', now()),
  ('00000000-0000-0000-0000-0000000000e4', 'admin', now());

insert into public.games (id, slug, name, provider, provider_id, status) values
  ('00000000-0000-0000-0000-0000000000ea', 'review-accept', 'Accept fixture', 'wikidata', 'Q9926122901', 'proposed'),
  ('00000000-0000-0000-0000-0000000000eb', 'review-decline', 'Decline fixture', 'wikidata', 'Q9926122902', 'proposed'),
  ('00000000-0000-0000-0000-0000000000ec', 'review-pending', 'Pending fixture', 'wikidata', 'Q9926122903', 'proposed');
insert into private.game_proposals (game_id, proposer_id)
select g.id, '00000000-0000-0000-0000-0000000000e1' from public.games g where g.slug like 'review-%';

set local role anon;
select throws_ok($$select * from public.my_game_proposals()$$, '42501', null, 'visitors cannot invoke history');
select throws_ok($$select * from public.admin_pending_game_proposals()$$, '42501', null, 'visitors cannot invoke review');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}';
select throws_ok($$select * from public.admin_pending_game_proposals()$$, '42501', 'not_allowed', 'members cannot list review rows');
select throws_ok($$select public.admin_review_game_proposal('00000000-0000-0000-0000-0000000000ea', true)$$,
  '42501', 'not_allowed', 'a proposer cannot approve their own proposal');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000e2","role":"authenticated"}';
select results_eq($$select qid from public.admin_pending_game_proposals() where qid in ('Q9926122901','Q9926122902','Q9926122903')$$,
  array['Q9926122901','Q9926122902','Q9926122903'], 'the admin sees the pending metadata');
select throws_ok($$select public.admin_review_game_proposal('00000000-0000-0000-0000-0000000000eb', false, E' \t\n')$$,
  '23514', 'invalid_reason', 'a rejection needs a non-blank reason');
select throws_ok($$select public.admin_review_game_proposal('00000000-0000-0000-0000-0000000000eb', false, repeat('x',201))$$,
  '23514', 'invalid_reason', 'a rejection reason has at most 200 characters');
select throws_ok($$select public.admin_review_game_proposal('00000000-0000-0000-0000-0000000000ea', true, '')$$,
  '23514', 'invalid_reason', 'an approval cannot carry a reason');
select is(public.admin_review_game_proposal('00000000-0000-0000-0000-0000000000ea', true),
  'approved'::public.game_status, 'an admin approves a pending proposal');
select is(public.admin_review_game_proposal('00000000-0000-0000-0000-0000000000eb', false, E'\tOut of scope \n'),
  'rejected'::public.game_status, 'an admin can reject with a reason');
select results_eq($$select qid from public.admin_pending_game_proposals() where qid in ('Q9926122901','Q9926122902','Q9926122903')$$,
  array['Q9926122903'], 'decided items leave the queue');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000e4","role":"authenticated"}';
select throws_ok($$select public.admin_review_game_proposal('00000000-0000-0000-0000-0000000000ea', false, 'Another review')$$,
  'PT409', 'proposal_already_decided', 'a second admin receives a typed stale-decision error');

set local role anon;
select results_eq($$select slug from public.games where slug like 'review-%'$$,
  array['review-accept'], 'only the approved game appears in the public catalogue');
select results_eq($$select slug, popular, trending from public.game_link_rankings() where slug like 'review-%'$$,
  $$values ('review-accept', 0::bigint, 0::bigint)$$, 'the approved game enters the ranking projection');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000e3","role":"authenticated"}';
select is_empty($$select * from public.my_game_proposals()$$, 'other members cannot read the status or reason');

reset role;
update private.accounts set suspended_at = now(), suspension_reason = 'Test suspension'
  where user_id = '00000000-0000-0000-0000-0000000000e1';
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}';
select results_eq(
  $$select slug, status, rejection_reason from public.my_game_proposals() order by slug$$,
  $$values ('review-accept','approved'::public.game_status,null::text),
           ('review-decline','rejected'::public.game_status,'Out of scope'),
           ('review-pending','proposed'::public.game_status,null::text)$$,
  'even while suspended the owner can read all statuses and their trimmed reason');

select * from finish();
rollback;
