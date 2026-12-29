begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000e1', 'zz-proposal-lookup@example.com');
insert into private.accounts (user_id, joined_at) values
  ('00000000-0000-0000-0000-0000000000e1', now());
insert into public.games (slug, name, provider, provider_id, status) values
  ('fixture-pending', 'Pending fixture', 'wikidata', 'Q9926122901', 'proposed'),
  ('fixture-rejected', 'Rejected fixture', 'wikidata', 'Q9926122902', 'rejected'),
  ('fixture-other-provider', 'Other fixture', 'test', 'Q9926122903', 'approved');

set local role anon;
select throws_ok($$select * from public.game_proposal_lookup(array['Q9926122901'])$$,
  '42501', null, 'a visitor cannot probe IDs');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}';
select results_eq(
  $$select * from public.game_proposal_lookup(array['Q9926122901', 'Q9926122902', 'Q9926122903', 'Q49740']) order by qid$$,
  $$values ('Q49740', 'approved'::public.game_status), ('Q9926122901', 'proposed'::public.game_status), ('Q9926122902', 'rejected'::public.game_status)$$,
  'an active member sees only the ID and state of matching Wikidata games');
select is_empty($$select * from public.game_proposal_lookup('{}')$$, 'an empty lookup returns no matches');
select throws_ok($$select * from public.game_proposal_lookup(array_fill('Q1'::text, array[13]))$$,
  '22023', 'invalid_qids', 'oversized batches are rejected');
select throws_ok($$select * from public.game_proposal_lookup(array['Q1', null])$$,
  '22023', 'invalid_qids', 'null IDs are rejected');
select throws_ok($$select * from public.game_proposal_lookup(array['Q01'])$$,
  '22023', 'invalid_qids', 'noncanonical IDs are rejected');

reset role;
update private.accounts set suspended_at = now(), suspension_reason = 'Test suspension'
  where user_id = '00000000-0000-0000-0000-0000000000e1';
set local role authenticated;
select throws_ok($$select * from public.game_proposal_lookup(array['Q9926122901'])$$,
  '42501', 'not_allowed', 'a suspended member cannot probe IDs');

select * from finish();
rollback;
