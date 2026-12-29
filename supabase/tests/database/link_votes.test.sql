begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000d1', 'zz-vote-author@example.com'),
  ('00000000-0000-0000-0000-0000000000d2', 'zz-vote-voter@example.com');
insert into private.accounts (user_id, joined_at) values
  ('00000000-0000-0000-0000-0000000000d1', now()),
  ('00000000-0000-0000-0000-0000000000d2', now());
update public.profiles set pseudonym = 'Vote-author' where id = '00000000-0000-0000-0000-0000000000d1';
insert into public.games (slug, name, provider, provider_id, status)
values ('zz-vote', 'Vote game', 'test', 'vote-game', 'approved');
insert into private.links (id, game_id, author_id, url, title, type, language, created_at)
select v.id::uuid, g.id, '00000000-0000-0000-0000-0000000000d1',
  'https://example.com/zz-vote/' || v.title, v.title, 'article', 'en', v.created_at
from public.games g cross join (values
  ('00000000-0000-0000-0000-0000000000da', 'Older', now() - interval '2 days'),
  ('00000000-0000-0000-0000-0000000000db', 'Newer', now() - interval '1 day')
) v(id, title, created_at) where g.slug = 'zz-vote';

select table_privs_are('private', 'link_votes', 'authenticated', '{}', 'clients cannot access votes directly');
select ok(not has_function_privilege('anon', 'public.set_link_vote(uuid,boolean)', 'execute'),
  'visitors cannot cast votes');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000d1","role":"authenticated"}';
select throws_ok(
  $$select * from public.set_link_vote('00000000-0000-0000-0000-0000000000da', true)$$,
  '42501', 'not_allowed', 'authors cannot vote on their own links');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000d2","role":"authenticated"}';
select results_eq(
  $$select * from public.set_link_vote('00000000-0000-0000-0000-0000000000da', true)$$,
  $$values (1::bigint, true)$$, 'an eligible member can upvote');
select results_eq(
  $$select * from public.set_link_vote('00000000-0000-0000-0000-0000000000da', true)$$,
  $$values (1::bigint, true)$$, 'repeating the request does not add a second vote');
select results_eq($$select title, upvotes, voted, can_vote from public.game_links('zz-vote')$$,
  $$values ('Older', 1::bigint, true, true), ('Newer', 0::bigint, false, true)$$,
  'the voter sees their selection and the voted link ranks first');
select results_eq(
  $$select * from public.set_link_vote('00000000-0000-0000-0000-0000000000da', false)$$,
  $$values (0::bigint, false)$$, 'the member can withdraw their vote');
select results_eq($$select title from public.game_links('zz-vote')$$,
  array['Newer', 'Older'], 'newer links win a tie');
select * from public.set_link_vote('00000000-0000-0000-0000-0000000000da', true);

reset role;
update private.accounts set suspended_at = now(), suspension_reason = 'Test suspension'
where user_id = '00000000-0000-0000-0000-0000000000d2';
set local role authenticated;
select throws_ok(
  $$select * from public.set_link_vote('00000000-0000-0000-0000-0000000000da', false)$$,
  '42501', 'not_allowed', 'suspension prevents withdrawal');
select results_eq($$select upvotes, can_vote from public.game_links('zz-vote') where title = 'Older'$$,
  $$values (1::bigint, false)$$, 'existing votes still count during suspension');

reset role;
delete from auth.users where id = '00000000-0000-0000-0000-0000000000d2';
select is((select upvotes from public.game_links('zz-vote') where title = 'Older'),
  0::bigint, 'deleting the voter removes their vote');
delete from auth.users where id = '00000000-0000-0000-0000-0000000000d1';
set local role anon;
set local request.jwt.claims = '{}';
select results_eq($$select title, pseudonym, voted, can_vote from public.game_links('zz-vote')$$,
  $$values ('Newer', null::text, false, false), ('Older', null::text, false, false)$$,
  'public links remain without their former author');

select * from finish();
rollback;
