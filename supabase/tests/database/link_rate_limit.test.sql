begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000f1', 'zz-quota-member@example.com'),
  ('00000000-0000-0000-0000-0000000000f2', 'zz-quota-admin@example.com');
insert into private.accounts (user_id, role, joined_at) values
  ('00000000-0000-0000-0000-0000000000f1', 'member', now()),
  ('00000000-0000-0000-0000-0000000000f2', 'admin', now());
insert into public.games (slug, name, provider, provider_id, status) values
  ('zz-quota-one', 'Quota One', 'test', 'quota-one', 'approved'),
  ('zz-quota-two', 'Quota Two', 'test', 'quota-two', 'approved');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000f1","role":"authenticated"}';
select is(
  (select count(*) from generate_series(1, 10) n
    cross join lateral public.add_link('zz-quota-one', 'https://example.com/quota/' || n, 'Guide', 'article', 'en')
    where outcome = 'added'),
  10::bigint, 'a member can add ten links');
select throws_ok(
  $$select * from public.add_link('zz-quota-two', 'https://example.com/quota/11', 'Guide', 'article', 'en')$$,
  'PT429', 'link_rate_limit', 'the eleventh submission is rejected across games');
select is(
  (select outcome from public.add_link('zz-quota-one', 'https://example.com/quota/1', 'Guide', 'article', 'en')),
  'listed', 'a duplicate still reports the existing link when the quota is full');
select public.delete_link((select id from public.game_links('zz-quota-one') where url = 'https://example.com/quota/1'));
select throws_ok(
  $$select * from public.add_link('zz-quota-two', 'https://example.com/quota/11', 'Guide', 'article', 'en')$$,
  'PT429', 'link_rate_limit', 'deleting a link does not free a slot');
select is_empty($$select id from public.game_links('zz-quota-two')$$, 'a refused link is not stored');

reset role;
update private.link_submissions set added_at = clock_timestamp() - interval '1 hour'
where author_id = '00000000-0000-0000-0000-0000000000f1';
set local role authenticated;
select is(
  (select outcome from public.add_link('zz-quota-two', 'https://example.com/quota/11', 'Guide', 'article', 'en')),
  'added', 'a submission one hour old no longer counts');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000f2","role":"authenticated"}';
select is(
  (select count(*) from generate_series(1, 11) n
    cross join lateral public.add_link('zz-quota-one', 'https://example.com/admin-quota/' || n, 'Guide', 'article', 'en')
    where outcome = 'added'),
  11::bigint, 'the admin is exempt from the limit');

select * from finish();
rollback;
