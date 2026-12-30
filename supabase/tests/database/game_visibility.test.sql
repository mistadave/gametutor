-- Hidden games: who can hide and read them, and what hiding takes away. Everything is rolled back at the end.
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

-- f1 is a member, f2 the admin, f3 a suspended admin.
insert into auth.users (id, email)
select ('00000000-0000-0000-0000-0000000000' || n)::uuid, 'zz-visibility-' || n || '@example.com'
from unnest(array['f1', 'f2', 'f3']) n;
insert into private.accounts (user_id, role, joined_at, guidelines_accepted_at, suspended_at, suspension_reason) values
  ('00000000-0000-0000-0000-0000000000f1', 'member', now(), now(), null, null),
  ('00000000-0000-0000-0000-0000000000f2', 'admin', now(), now(), null, null),
  ('00000000-0000-0000-0000-0000000000f3', 'admin', now(), now(), now(), 'Test suspension');

insert into public.games (id, slug, name, provider, provider_id, status) values
  ('00000000-0000-0000-0000-0000000000fa', 'visibility-game', 'Visibility fixture', 'wikidata', 'Q9926125001', 'approved'),
  ('00000000-0000-0000-0000-0000000000fb', 'visibility-proposed', 'Proposed fixture', 'wikidata', 'Q9926125002', 'proposed');

create function pg_temp.hide(n text, hidden boolean) returns void language sql as $$
  select public.admin_set_game_hidden(('00000000-0000-0000-0000-0000000000' || n)::uuid, hidden)
$$;
grant execute on function pg_temp.hide(text, boolean) to anon, authenticated;

select ok(not is_hidden, 'a game is visible unless the admin hides it')
  from public.games where slug = 'visibility-game';

-- Everybody but the live admin

set local role anon;
select throws_ok($$select pg_temp.hide('fa', true)$$, '42501', null, 'a visitor cannot hide a game');
select throws_ok($$select * from public.admin_hidden_games()$$, '42501', null, 'a visitor cannot list hidden games');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000f1","role":"authenticated"}';
select throws_ok($$select pg_temp.hide('fa', true)$$, '42501', 'not_allowed', 'a member cannot hide a game');
select throws_ok($$select * from public.admin_hidden_games()$$, '42501', 'not_allowed',
  'a member cannot list hidden games');
select throws_ok($$select * from public.admin_hidden_game('visibility-game')$$, '42501', 'not_allowed',
  'a member cannot read a hidden game');
select throws_ok($$select * from public.admin_hidden_game_links('visibility-game')$$, '42501', 'not_allowed',
  'a member cannot read the links of a hidden game');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000f3","role":"authenticated"}';
select throws_ok($$select pg_temp.hide('fa', true)$$, '42501', 'not_allowed', 'a suspended admin cannot hide a game');

-- The admin

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000f2","role":"authenticated"}';
select throws_ok($$select pg_temp.hide('fb', true)$$, 'P0001', 'no_such_game', 'only an approved game can be hidden');
select lives_ok($$select pg_temp.hide('fa', true), pg_temp.hide('fa', true)$$, 'the admin hides a game, also twice');
select results_eq($$select slug from public.admin_hidden_game('visibility-game')$$, array['visibility-game'],
  'the admin reads the hidden game');
select is_empty($$select 1 from public.games where slug = 'visibility-game'$$,
  'the public table leaves a hidden game out, also for the admin');

set local role anon;
select is_empty($$select 1 from public.games where slug = 'visibility-game'$$, 'a visitor does not see a hidden game');

select * from finish();
rollback;
