begin;
create extension if not exists pgtap with schema extensions;
select plan(15);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000e1', 'zz-proposer@example.com'),
  ('00000000-0000-0000-0000-0000000000e2', 'zz-suspended-proposer@example.com'),
  ('00000000-0000-0000-0000-0000000000e3', 'zz-joining-proposer@example.com');
insert into private.accounts (user_id, joined_at, suspended_at, suspension_reason) values
  ('00000000-0000-0000-0000-0000000000e1', now(), null, null),
  ('00000000-0000-0000-0000-0000000000e2', now(), now(), 'Test suspension');

insert into public.games (slug, name, provider, provider_id, status) values
  ('fixture-game-q9926122901', 'Unrelated fixture', 'test', 'conflicting-slug', 'approved');

select table_privs_are('private', 'game_proposals', 'anon', '{}', 'visitors cannot read or write proposal metadata');
select table_privs_are('private', 'game_proposals', 'authenticated', '{}', 'members cannot read or write proposal metadata directly');
select table_privs_are('public', 'games', 'anon', '{SELECT}', 'visitors cannot write games');
select table_privs_are('public', 'games', 'authenticated', '{SELECT}', 'members cannot write games');

set local role anon;
select throws_ok(
  $$select * from public.submit_game_proposal(null, 'Q9926122901', 'Fixture game', 'other', '{}', '{}')$$,
  '42501', null, 'visitors cannot call the trusted RPC');
set local role authenticated;
select throws_ok(
  $$select * from public.submit_game_proposal('00000000-0000-0000-0000-0000000000e1', 'Q9926122901', 'Fixture game', 'other', '{}', '{}')$$,
  '42501', null, 'members cannot call the trusted RPC');

set local role service_role;
select throws_ok(
  $$select * from public.submit_game_proposal('00000000-0000-0000-0000-0000000000e2', 'Q9926122901', 'Fixture game', 'other', '{}', '{}')$$,
  '42501', 'not_allowed', 'suspended accounts cannot submit');
select throws_ok(
  $$select * from public.submit_game_proposal('00000000-0000-0000-0000-0000000000e3', 'Q9926122901', 'Fixture game', 'other', '{}', '{}')$$,
  '42501', 'not_allowed', 'joining accounts cannot submit');
select results_eq(
  $$select status, submitted from public.submit_game_proposal('00000000-0000-0000-0000-0000000000e1', 'Q9926122901', 'Fixture game', 'other', '{}', '{}')$$,
  $$values ('proposed'::public.game_status, true)$$, 'the service can submit on behalf of a joined active member');
select results_eq(
  $$select * from public.submit_game_proposal('00000000-0000-0000-0000-0000000000e1', 'Q9926122901', 'Fixture game renamed', 'other', '{}', '{}')$$,
  $$values (null::uuid, 'proposed'::public.game_status, false)$$, 'the pending ID is reserved');

reset role;
select results_eq(
  $$select slug, name, proposer_id from public.games join private.game_proposals on game_id = id where provider_id = 'Q9926122901'$$,
  $$values ('fixture-game-q9926122901-1', 'Fixture game', '00000000-0000-0000-0000-0000000000e1'::uuid)$$,
  'exactly one proposal exists and the conflicting slug stays reserved');
set local role anon;
select is_empty($$select * from public.games where provider_id = 'Q9926122901'$$, 'pending games are invisible to visitors');

reset role;
update public.games set status = 'approved' where provider_id = 'Q9926122901';
set local role service_role;
select results_eq(
  $$select * from public.submit_game_proposal('00000000-0000-0000-0000-0000000000e1', 'Q9926122901', 'Fixture game', 'other', '{}', '{}')$$,
  $$values (null::uuid, 'approved'::public.game_status, false)$$, 'the approved ID is reserved');

reset role;
update public.games set status = 'rejected' where provider_id = 'Q9926122901';
set local role service_role;
select results_eq(
  $$select * from public.submit_game_proposal('00000000-0000-0000-0000-0000000000e1', 'Q9926122901', 'Fixture game', 'other', '{}', '{}')$$,
  $$values (null::uuid, 'rejected'::public.game_status, false)$$, 'the rejected ID is reserved');

reset role;
delete from auth.users where id = '00000000-0000-0000-0000-0000000000e1';
select results_eq(
  $$select proposer_id from private.game_proposals join public.games on game_id = id where provider_id = 'Q9926122901'$$,
  $$values (null::uuid)$$, 'removing the account preserves its proposal without attribution');

select * from finish();
rollback;
