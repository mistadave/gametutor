begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000b1', 'zz-rank-first@example.com'),
  ('00000000-0000-0000-0000-0000000000b2', 'zz-rank-second@example.com');
insert into public.games (slug, name, provider, provider_id, status) values
  ('zz-rank-main', 'Rank game', 'test', 'rank-game', 'approved'),
  ('zz-rank-empty', 'Empty rank game', 'test', 'rank-empty', 'approved'),
  ('zz-rank-hidden', 'Hidden rank game', 'test', 'rank-hidden', 'proposed');
insert into private.links (id, game_id, url, title, type, language, created_at, removed_at, removal_reason)
select v.id::uuid, g.id, 'https://example.com/zz-rank/' || v.id,
  'A ranked link', 'article', 'en', v.created_at,
  case when v.removed then now() end, case when v.removed then 'Test removal' end
from (values
  ('zz-rank-main', '00000000-0000-0000-0000-0000000000ba', now() - interval '29 days', false),
  ('zz-rank-main', '00000000-0000-0000-0000-0000000000bb', now() - interval '31 days', false),
  ('zz-rank-main', '00000000-0000-0000-0000-0000000000bc', now(), true),
  ('zz-rank-hidden', '00000000-0000-0000-0000-0000000000bd', now(), false)
) v(slug, id, created_at, removed) join public.games g on g.slug = v.slug;

insert into private.link_votes (link_id, voter_id, created_at) values
  ('00000000-0000-0000-0000-0000000000ba', '00000000-0000-0000-0000-0000000000b1', now() - interval '2 days'),
  ('00000000-0000-0000-0000-0000000000ba', '00000000-0000-0000-0000-0000000000b2', now() - interval '3 days'),
  ('00000000-0000-0000-0000-0000000000bb', '00000000-0000-0000-0000-0000000000b1', now() - interval '29 days'),
  ('00000000-0000-0000-0000-0000000000bb', '00000000-0000-0000-0000-0000000000b2', now() - interval '31 days'),
  ('00000000-0000-0000-0000-0000000000bc', '00000000-0000-0000-0000-0000000000b1', now());

set local role anon;
select results_eq(
  $$select popular, trending from public.game_link_rankings() where slug = 'zz-rank-main'$$,
  $$values (4::bigint, 4::bigint)$$,
  'each visible recent link and vote counts once; old votes still count for Popular');
select results_eq($$select popular, trending from public.game_link_rankings() where slug = 'zz-rank-empty'$$,
  $$values (0::bigint, 0::bigint)$$, 'approved games with no activity have zero scores');
select is_empty($$select 1 from public.game_link_rankings() where slug = 'zz-rank-hidden'$$,
  'unapproved games do not appear in ranking data');

select * from finish();
rollback;
