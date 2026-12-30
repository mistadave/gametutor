-- Hidden games: who can hide and read them, what hiding takes away and what showing brings back.
-- Everything is rolled back at the end.
begin;
create extension if not exists pgtap with schema extensions;
select plan(31);

-- f1 wrote the link and proposed the game, f2 is the admin, f3 a suspended admin, f4 votes and reports.
insert into auth.users (id, email)
select ('00000000-0000-0000-0000-0000000000' || n)::uuid, 'zz-visibility-' || n || '@example.com'
from unnest(array['f1', 'f2', 'f3', 'f4']) n;
insert into private.accounts (user_id, role, joined_at, guidelines_accepted_at, suspended_at, suspension_reason) values
  ('00000000-0000-0000-0000-0000000000f1', 'member', now(), now(), null, null),
  ('00000000-0000-0000-0000-0000000000f2', 'admin', now(), now(), null, null),
  ('00000000-0000-0000-0000-0000000000f3', 'admin', now(), now(), now(), 'Test suspension'),
  ('00000000-0000-0000-0000-0000000000f4', 'member', now(), now(), null, null);

insert into public.games (id, slug, name, provider, provider_id, status) values
  ('00000000-0000-0000-0000-0000000000fa', 'visibility-game', 'Visibility fixture', 'wikidata', 'Q9926125001', 'approved'),
  ('00000000-0000-0000-0000-0000000000fb', 'visibility-proposed', 'Proposed fixture', 'wikidata', 'Q9926125002', 'proposed');
insert into private.game_proposals (game_id, proposer_id)
values ('00000000-0000-0000-0000-0000000000fa', '00000000-0000-0000-0000-0000000000f1');
insert into private.links (id, game_id, author_id, url, title, type, language, tags) values
  ('00000000-0000-0000-0000-000000000fa1', '00000000-0000-0000-0000-0000000000fa',
   '00000000-0000-0000-0000-0000000000f1', 'https://example.com/visibility', 'Visibility link', 'article', 'en',
   '{zz-visibility}');

create function pg_temp.hide(n text, hidden boolean) returns void language sql as $$
  select public.admin_set_game_hidden(('00000000-0000-0000-0000-0000000000' || n)::uuid, hidden)
$$;
-- What the public functions give about the game: links, counted links, tag uses and ranking rows.
create function pg_temp.projections() returns text language sql as $$
  select concat_ws(' ',
    (select count(*) from public.game_links('visibility-game')),
    (select count(*) from public.link_counts() where slug = 'visibility-game'),
    (select count(*) from public.link_tags() where tag = 'zz-visibility'),
    (select count(*) from public.game_link_rankings() where slug = 'visibility-game'))
$$;
create function pg_temp.vote(voted boolean) returns bigint language sql as $$
  select upvotes from public.set_link_vote('00000000-0000-0000-0000-000000000fa1', voted)
$$;
create function pg_temp.add() returns text language sql as $$
  select outcome from public.add_link('visibility-game', 'https://example.com/visibility/2', 'Second', 'article', 'en')
$$;
create function pg_temp.report() returns text language sql as $$
  select outcome from public.report_link('00000000-0000-0000-0000-000000000fa1', 'broken')
$$;
grant execute on function pg_temp.hide(text, boolean), pg_temp.projections(), pg_temp.vote(boolean), pg_temp.add(),
  pg_temp.report() to anon, authenticated;

select ok(not is_hidden, 'a game is visible unless the admin hides it')
  from public.games where slug = 'visibility-game';

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000f4","role":"authenticated"}';
select is(pg_temp.vote(true) || ', ' || pg_temp.report() || ', ' || pg_temp.projections(), '1, reported, 1 1 1 1',
  'before hiding the game has its link, vote, report and projections');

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

select is(pg_temp.projections(), '0 0 0 0', 'no projection gives a hidden game, also not to the admin');
select throws_ok($$select pg_temp.add()$$, 'P0001', 'no_such_game', 'the admin cannot add a link to a hidden game');
select results_eq(
  $$select id::text, upvotes, can_vote from public.admin_hidden_game_links('visibility-game')$$,
  $$values ('00000000-0000-0000-0000-000000000fa1', 1::bigint, false)$$,
  'the admin reads the kept link and its vote, and cannot vote on it');
select is(
  (select public.admin_resolve_link_report(report_id, 'dismiss') from public.admin_open_link_reports()
    where link_id = '00000000-0000-0000-0000-000000000fa1'),
  'dismissed', 'the admin still reads and decides a report of a hidden game');

set local role anon;
select is_empty($$select 1 from public.games where slug = 'visibility-game'$$, 'a visitor does not see a hidden game');
select is_empty(
  $$select 1 from public.game_links('visibility-game')
    union all select 1 from public.link_counts() where slug = 'visibility-game'
    union all select 1 from public.game_link_rankings() where slug = 'visibility-game'$$,
  'a visitor gets no link, count or ranking of a hidden game');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000f4","role":"authenticated"}';
select is(pg_temp.projections(), '0 0 0 0', 'a member gets nothing of a hidden game');
select throws_ok($$select pg_temp.add()$$, 'P0001', 'no_such_game', 'a member cannot add a link to it');
select throws_ok($$select pg_temp.vote(false)$$, 'P0001', 'no_such_link', 'a member cannot change a vote of it');
select throws_ok($$select pg_temp.report()$$, 'P0001', 'no_such_link', 'a member cannot report a link of it');
select is_empty($$select 1 from public.my_links() union all select 1 from public.my_game_proposals()$$,
  'the own links and proposals of others stay private');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000f1","role":"authenticated"}';
select results_eq($$select id::text, game_slug, upvotes from public.my_links()$$,
  $$values ('00000000-0000-0000-0000-000000000fa1', 'visibility-game', 1::bigint)$$,
  'the author keeps the link of a hidden game in their own list');
select results_eq(
  $$select slug, status::text from public.my_game_proposals()
    union all select qid, status::text from public.game_proposal_lookup(array['Q9926125001'])$$,
  $$values ('visibility-game', 'approved'), ('Q9926125001', 'approved')$$,
  'the proposal history and the reservation of the game are unchanged');

-- Shown again

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000f2","role":"authenticated"}';
select lives_ok($$select pg_temp.hide('fa', false)$$, 'the admin shows the game again');
select is_empty($$select 1 from public.admin_hidden_game_links('visibility-game')$$,
  'a shown game is not among the hidden ones');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000f4","role":"authenticated"}';
select is(pg_temp.projections(), '1 1 1 1', 'every projection has the game again');
select results_eq($$select id::text, upvotes, voted from public.game_links('visibility-game')$$,
  $$values ('00000000-0000-0000-0000-000000000fa1', 1::bigint, true)$$,
  'the same link is back with the same vote');

set local role anon;
select isnt_empty($$select 1 from public.games where slug = 'visibility-game'$$, 'a visitor sees the game again');

select * from finish();
rollback;
