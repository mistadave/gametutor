-- The rules of tutorial links, against people who call the database directly: the address rules, the
-- duplicates, the limits, the removed links and what each function shows to whom.
-- The fixtures are games and people of their own (ids ..c1 to ..c5, names zz-c1..), and every check
-- looks at them only, because the developer's database holds real and demo links.
-- Everything, fixtures included, is rolled back at the end.
begin;
create extension if not exists pgtap with schema extensions;
select plan(90);

-- Games: "hidden" is not approved. People: c1 is joining, c2 a member, c3 suspended, c4 the admin,
-- c5 a member who only wrote the links of the game "order" and whose account gets deleted.
insert into public.games (slug, name, provider, provider_id, status)
select 'zz-c1-' || n, 'zz c1 ' || n, 'test', 'c1-' || n,
  (case when n = 'hidden' then 'proposed' else 'approved' end)::public.game_status
from unnest(array['game', 'other', 'order', 'two', 'gone', 'empty', 'hidden', 'mod']) n;
insert into auth.users (instance_id, id, aud, role, email)
select '00000000-0000-0000-0000-000000000000', ('00000000-0000-0000-0000-0000000000' || n)::uuid,
  'authenticated', 'authenticated', 'zz-' || n || '@example.com'
from unnest(array['c1', 'c2', 'c3', 'c4', 'c5']) n;
update public.profiles set pseudonym = 'zz-' || right(id::text, 2) where id::text ~ '-0000000000c[2-5]$';
insert into private.accounts (user_id, role, joined_at, suspended_at, suspension_reason)
values
  ('00000000-0000-0000-0000-0000000000c2', 'member', now(), null, null),
  ('00000000-0000-0000-0000-0000000000c3', 'member', now(), now(), 'zz reason'),
  ('00000000-0000-0000-0000-0000000000c4', 'admin', now(), null, null),
  ('00000000-0000-0000-0000-0000000000c5', 'member', now(), null, null);

-- Links with fixed times, ids and tags, for what the functions read.
insert into private.links (id, game_id, author_id, url, title, type, language, tags, created_at, removed_at, removal_reason)
select ('00000000-0000-0000-0000-00000000' || v.id)::uuid, g.id, '00000000-0000-0000-0000-0000000000c5',
  'https://example.com/zz-c1-' || v.id, v.title, 'article', 'en', v.tags, v.created,
  case when v.removed then now() end, case when v.removed then 'zz reason' end
from (values
  ('order', '1100', 'Oldest', '{zz-c1-b}'::text[], timestamptz '2001-01-01', false),
  ('order', '11b2', 'Second B', '{zz-c1-top}', '2002-01-01', false),
  ('order', '11a1', 'Second A', '{zz-c1-top,zz-c1-a}', '2002-01-01', false),
  ('order', '11c3', 'Removed', '{zz-c1-top,zz-c1-removed}', '2003-01-01', true),
  ('two', '2100', 'One', '{}', '2001-01-01', false),
  ('two', '2200', 'Two', '{}', '2001-01-01', false),
  ('two', '2300', 'Removed', '{}', '2001-01-01', true),
  ('gone', '3100', 'Removed', '{}', '2001-01-01', true),
  ('hidden', '4100', 'Hidden', '{zz-c1-top,zz-c1-hidden}', '2001-01-01', false)
) v(game, id, title, tags, created, removed)
join public.games g on g.slug = 'zz-c1-' || v.game;

-- One call of add_link: the outcome, or the error code.
create function pg_temp.add(p_url text, p_title text default 'zz title', p_tags text[] default '{}',
  p_description text default '') returns text language plpgsql as $$
begin
  return (select outcome from public.add_link('zz-c1-game', p_url, p_title, 'article', 'en', p_tags, p_description));
exception when others then
  return sqlstate;
end $$;
grant execute on function pg_temp.add(text, text, text[], text) to anon, authenticated;

-- The table

select ok(
  (select relrowsecurity from pg_class where oid = 'private.links'::regclass),
  'row level security is on for links'
);
select table_privs_are('private', 'links', 'anon', array[]::text[], 'anon has no right on links');
select table_privs_are('private', 'links', 'authenticated', array[]::text[], 'authenticated has no right on links');
select is_empty(
  $$select column_name, grantee, privilege_type from information_schema.column_privileges
    where table_schema = 'private' and table_name = 'links' and grantee in ('anon', 'authenticated', 'PUBLIC')$$,
  'no single column of links grants anything'
);
select is(
  enum_range(null::public.link_type)::text[], array['video', 'article', 'wiki', 'forum', 'tool', 'other'],
  'the link types are those of D-01, in order'
);
select is(
  enum_range(null::public.link_language)::text[], array['de', 'en', 'fr', 'it', 'other'],
  'the languages are those of D-02, in order'
);

-- Who may add

set local role anon;
select is(pg_temp.add('https://example.com/zz-c1-who'), '42501', 'a visitor cannot add a link');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select is(pg_temp.add('https://example.com/zz-c1-who'), '42501', 'a joining person cannot add a link');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}';
select is(pg_temp.add('https://example.com/zz-c1-who'), '42501', 'a suspended member cannot add a link');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c4","role":"authenticated"}';
select is(pg_temp.add('https://example.com/zz-c1-admin'), 'added', 'the admin adds a link');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}';
select is(pg_temp.add('https://example.com/zz-c1-who'), 'added', 'a member adds a link');

-- Addresses

select is(
  array(select pg_temp.add(u) from unnest(array[
    'http://example.com/zz-c1-http',
    'https://example.com/zz-c1-https',
    'https://example.com:65535/zz-c1-port',
    'https://[2001:db8::1]/zz-c1-ipv6',
    'https://bücher.example/zz-c1-idn',
    '  https://example.com/zz-c1-spaces  ',
    'https://example.com/' || repeat('a', 1980),
    'https://example.com/' || repeat('é', 1980)
  ]) u),
  array_fill('added'::text, array[8]),
  'http, https, port 65535, IPv6, an international host, spaces around, 2000 characters and 2000 multi-byte characters are accepted'
);
select is(
  array(select pg_temp.add(u, 'zz refused') from unnest(array[
    'javascript:alert(1)',
    'data:text/html,zz',
    'ftp://example.com/zz',
    'example.com/zz',
    'https:///zz',
    'https://user@example.com/zz',
    'https://user:word@example.com/zz',
    'https://example.com/z z',
    'https://example.com/z\z',
    'https://example.com/z' || chr(10) || 'z',
    'https://example.com:65536/zz',
    'https://example.com/' || repeat('a', 1981),
    ''
  ]) u),
  array_fill('23514'::text, array[13]),
  'javascript, data, ftp, no scheme, no host, a user name with and without password, a space, a backslash, a line break, port 65536, 2001 characters and nothing are refused'
);
reset role;
select is_empty($$select url from private.links where title = 'zz refused'$$, 'a refused address stores nothing');

-- The same address

-- These cases exercise address equivalence in a fresh submission window.
update private.link_submissions set added_at = clock_timestamp() - interval '2 hours'
where author_id = '00000000-0000-0000-0000-0000000000c2';
set local role authenticated;
select is(pg_temp.add('https://example.com/zz-c1-same', 'First'), 'added', 'the first address is added');
select results_eq(
  $$select distinct a.outcome, a.link_id, a.link_title from unnest(array[
      'https://example.com/zz-c1-same',
      'http://example.com/zz-c1-same',
      'https://EXAMPLE.COM/zz-c1-same',
      'https://www.example.com/zz-c1-same',
      'https://example.com:443/zz-c1-same',
      'http://example.com:80/zz-c1-same',
      'https://example.com/zz-c1-same/',
      'https://example.com/zz-c1-same?utm_source=zz',
      'https://example.com/zz-c1-same?si=zz',
      'https://example.com/zz-c1-same?fbclid=zz',
      'https://example.com/zz-c1-same?gclid=zz'
    ]) u cross join lateral public.add_link('zz-c1-game', u, 'Again', 'article', 'en') a$$,
  $$select 'listed', id, title from public.game_links('zz-c1-game') where url = 'https://example.com/zz-c1-same'$$,
  'scheme, host case, www, default port, trailing slash and tracking parameters make no new address'
);

select is(pg_temp.add('https://www.youtube.com/watch?v=zz-c1-video', 'Video'), 'added', 'a video is added');
select results_eq(
  $$select distinct a.outcome, a.link_id, a.link_title from unnest(array[
      'https://youtube.com/watch?v=zz-c1-video',
      'https://m.youtube.com/watch?v=zz-c1-video',
      'https://youtu.be/zz-c1-video',
      'https://www.youtube.com/shorts/zz-c1-video',
      'https://www.youtube.com/live/zz-c1-video',
      'https://www.youtube.com/embed/zz-c1-video'
    ]) u cross join lateral public.add_link('zz-c1-game', u, 'Again', 'video', 'en') a$$,
  $$select 'listed', id, title from public.game_links('zz-c1-game') where title = 'Video'$$,
  'watch, m., youtu.be, shorts, live and embed are one video'
);
select results_eq(
  $$select distinct a.outcome, a.link_id, a.link_title from unnest(array[
      'https://www.youtube.com/watch?v=zz-c1-video&list=PLzzC1list&index=2',
      'https://youtu.be/zz-c1-video?list=PLzzC1list'
    ]) u cross join lateral public.add_link('zz-c1-game', u, 'Again', 'video', 'en') a$$,
  $$select 'listed', id, title from public.game_links('zz-c1-game') where title = 'Video'$$,
  'a video opened from a playlist is the video'
);
select is(
  pg_temp.add('https://www.youtube.com/playlist?list=PLzzC1list', 'Playlist'), 'added',
  'the playlist is added beside its video'
);
select results_eq(
  $$select distinct a.outcome, a.link_id, a.link_title from unnest(array[
      'https://youtube.com/playlist?list=PLzzC1list',
      'https://m.youtube.com/playlist?list=PLzzC1list',
      'http://www.youtube.com/playlist?list=PLzzC1list',
      'https://www.youtube.com/playlist/?list=PLzzC1list',
      'https://www.youtube.com/playlist?list=PLzzC1list&si=zz',
      'https://www.youtube.com/playlist?list=PLzzC1list&index=2',
      'https://www.youtube.com/playlist?feature=share&list=PLzzC1list',
      'https://www.youtube.com/playlist?list=PLzzC1list#zz'
    ]) u cross join lateral public.add_link('zz-c1-game', u, 'Again', 'video', 'en') a$$,
  $$select 'listed', id, title from public.game_links('zz-c1-game') where title = 'Playlist'$$,
  'all forms of one playlist are one address (D-16)'
);
select is(
  array(select pg_temp.add(u) from unnest(array[
    'https://www.youtube.com/playlist?list=PLzzC1other',
    'https://www.youtube.com/playlist?list=plzzc1list',
    'https://music.youtube.com/playlist?list=PLzzC1list',
    'https://www.youtube.com/playlist',
    'https://www.youtube.com/playlist?list='
  ]) u),
  array_fill('added'::text, array[5]),
  'another list, another case, music.youtube.com and a playlist path without a list are addresses of their own'
);
reset role;
update private.link_submissions set added_at = clock_timestamp() - interval '2 hours'
where author_id = '00000000-0000-0000-0000-0000000000c2';
set local role authenticated;
select is(
  array(select pg_temp.add(u) from unnest(array[
    'https://example.com/zz-c1-same/more',
    'https://example.com/zz-c1-same?page=2',
    'https://example.com/zz-c1-same#part',
    'https://example.com/zz-C1-same'
  ]) u),
  array_fill('added'::text, array[4]),
  'another path, parameter, fragment or case of the path is another address'
);
select results_eq(
  $$select outcome from public.add_link('zz-c1-other', 'https://example.com/zz-c1-same', 'zz title', 'article', 'en')$$,
  array['added'],
  'the same address is new for another game'
);

-- A removed address

reset role;
update private.links set removed_at = now(), removal_reason = 'zz reason'
where url = 'https://example.com/zz-c1-same' and title = 'First';
set local role authenticated;
select results_eq(
  $$select * from public.add_link('zz-c1-game', 'https://example.com/zz-c1-same', 'Again', 'article', 'en')$$,
  $$values ('removed', null::uuid, null::text)$$,
  'a member gets "removed" without id and title'
);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c4","role":"authenticated"}';
select results_eq(
  $$select outcome, link_id from public.add_link('zz-c1-game', 'https://example.com/zz-c1-same', 'Again', 'article', 'en')$$,
  $$select 'removed', id from public.game_links('zz-c1-game') where title = 'First'$$,
  'the admin gets the id of the removed link'
);
reset role;
delete from private.links where url = 'https://example.com/zz-c1-same' and title = 'First';
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}';
select is(pg_temp.add('https://example.com/zz-c1-same'), 'added', 'after a deletion the address can be added again');

-- Limits and tags

reset role;
update private.link_submissions set added_at = clock_timestamp() - interval '2 hours'
where author_id = '00000000-0000-0000-0000-0000000000c2';
set local role authenticated;
select is(
  array[
    pg_temp.add('https://example.com/zz-c1-title-0', ''),
    pg_temp.add('https://example.com/zz-c1-title-150', repeat('é', 150)),
    pg_temp.add('https://example.com/zz-c1-title-151', repeat('é', 151))
  ],
  array['23514', 'added', '23514'],
  'a title has 1 to 150 characters'
);
select is(
  array[
    pg_temp.add('https://example.com/zz-c1-tag-30', p_tags => array[repeat('é', 30)]),
    pg_temp.add('https://example.com/zz-c1-tag-31', p_tags => array[repeat('é', 31)])
  ],
  array['added', '23514'],
  'a tag has at most 30 characters'
);
select is(
  array[
    pg_temp.add('https://example.com/zz-c1-tags-5', p_tags => array['a', 'b', 'c', 'd', 'e']),
    pg_temp.add('https://example.com/zz-c1-tags-6', p_tags => array['a', 'b', 'c', 'd', 'e', 'f'])
  ],
  array['added', '23514'],
  'a link has at most 5 tags'
);
select is(
  array[
    pg_temp.add('https://example.com/zz-c1-text-500', p_description => repeat('é', 500)),
    pg_temp.add('https://example.com/zz-c1-text-501', p_description => repeat('é', 501))
  ],
  array['added', '23514'],
  'a description has at most 500 characters'
);
select is(
  pg_temp.add('https://example.com/zz-c1-tags', p_tags => array[' Boss ', 'BOSS', 'boss  fight', '', 'boss fight']),
  'added', 'a link with untidy tags is added'
);
select results_eq(
  $$select tags from public.game_links('zz-c1-game') where url = 'https://example.com/zz-c1-tags'$$,
  $$values (array['boss', 'boss fight'])$$,
  'tags are stored trimmed, in lower case, without empty and repeated ones'
);
select is(
  pg_temp.add('https://example.com/zz-c1-comma', p_tags => array['a,b']), '23514',
  'a comma in a tag is refused'
);

-- game_links

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select results_eq(
  $$select title from public.game_links('zz-c1-order')$$,
  array['Second A', 'Second B', 'Oldest'],
  'a visitor reads the newest first, equal times by id, without the removed link'
);
select is_empty(
  $$select 1 from public.game_links('zz-c1-order') g where to_jsonb(g)::text like '%0000000000c5%'$$,
  'no returned column holds the user id of the author'
);
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}';
select results_eq(
  $$select title from public.game_links('zz-c1-order')$$,
  array['Second A', 'Second B', 'Oldest'],
  'a member does not see the removed link'
);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c4","role":"authenticated"}';
select results_eq(
  $$select title from public.game_links('zz-c1-order')$$,
  array['Removed', 'Second A', 'Second B', 'Oldest'],
  'the admin sees the removed link'
);
select is_empty($$select 1 from public.game_links('zz-c1-hidden')$$, 'a game that is not approved shows nothing');

-- link_counts

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select results_eq(
  $$select slug, links from public.link_counts()
    where slug in ('zz-c1-two', 'zz-c1-gone', 'zz-c1-empty', 'zz-c1-hidden')$$,
  $$values ('zz-c1-two', 2::bigint)$$,
  'visible links of approved games are counted, and a game without any has no row'
);
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}';
select results_eq(
  $$select slug, links from public.link_counts()
    where slug in ('zz-c1-two', 'zz-c1-gone', 'zz-c1-empty', 'zz-c1-hidden')$$,
  $$values ('zz-c1-two', 2::bigint)$$,
  'a member gets the same numbers as a visitor'
);

-- link_tags

select results_eq(
  $$select tag, uses from public.link_tags() where tag like 'zz-c1-%' or tag is null$$,
  $$values ('zz-c1-top', 2::bigint), ('zz-c1-a', 1::bigint), ('zz-c1-b', 1::bigint)$$,
  'tags come most used first, then by tag, from visible links of approved games only'
);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select isnt_empty($$select 1 from public.link_tags() where tag = 'zz-c1-top'$$, 'a joining person reads the tags');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}';
select isnt_empty($$select 1 from public.link_tags() where tag = 'zz-c1-top'$$, 'a suspended person reads the tags');
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$select * from public.link_tags()$$, '42501', null, 'a visitor cannot read the tags');

-- My links: the own links of c5, as they were inserted above

reset role;
insert into private.links (id, game_id, author_id, url, title, type, language, created_at)
select '00000000-0000-0000-0000-0000000011a5', id, '00000000-0000-0000-0000-0000000000c2',
  'https://example.com/zz-c1-11a5', 'Of another member', 'article', 'en', '2002-01-01'
from public.games where slug = 'zz-c1-other';
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c5","role":"authenticated"}';
select results_eq(
  $$select title, game_slug, game_name, removal_reason from public.my_links()$$,
  $$values
    ('Removed', 'zz-c1-order', 'zz c1 order', 'zz reason'),
    ('Second A', 'zz-c1-order', 'zz c1 order', null),
    ('Second B', 'zz-c1-order', 'zz c1 order', null),
    ('Oldest', 'zz-c1-order', 'zz c1 order', null),
    ('One', 'zz-c1-two', 'zz c1 two', null),
    ('Two', 'zz-c1-two', 'zz c1 two', null),
    ('Removed', 'zz-c1-two', 'zz c1 two', 'zz reason'),
    ('Removed', 'zz-c1-gone', 'zz c1 gone', 'zz reason'),
    ('Hidden', 'zz-c1-hidden', 'zz c1 hidden', null)$$,
  'the own links of all games, newest first, equal times by id, the removed ones with their reason, and no link of another between them'
);
select results_eq(
  $$select distinct pseudonym, removed_at is null, removal_reason is null from public.my_links() order by 2$$,
  $$values ('zz-c5', false, false), ('zz-c5', true, true)$$,
  'a removed link has its date and reason, and every row the own pseudonym'
);
create temp table zz_mine on commit drop as select * from public.my_links();
reset role;
update private.accounts set suspended_at = now(), suspension_reason = 'zz reason'
where user_id = '00000000-0000-0000-0000-0000000000c5';
set local role authenticated;
select results_eq(
  $$select * from public.my_links()$$, $$select * from zz_mine$$,
  'a suspended member reads the same own links'
);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}';
select results_eq(
  $$select distinct pseudonym from public.my_links()$$, array['zz-c2'],
  'another member gets their own links only'
);
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$select * from public.my_links()$$, '42501', null, 'a visitor has no own links to read');

-- Changing and deleting: links of c5 in a game of their own, so that nothing above or below moves

reset role;
update private.accounts set suspended_at = null, suspension_reason = null
where user_id = '00000000-0000-0000-0000-0000000000c5';
insert into private.links (id, game_id, author_id, url, title, type, language, created_at, removed_at, removal_reason)
select ('00000000-0000-0000-0000-00000000' || v.id)::uuid, g.id, '00000000-0000-0000-0000-0000000000c5',
  'https://example.com/zz-c1-' || v.id, v.title, 'article', 'en', v.created,
  case when v.removed then now() end, case when v.removed then 'zz reason' end
from (values
  ('5100', 'To change', timestamptz '2001-01-01', false),
  ('5200', 'Newer', '2002-01-01', false),
  ('5300', 'Removed', '2003-01-01', true)
) v(id, title, created, removed)
join public.games g on g.slug = 'zz-c1-empty';

-- One call of update_link or delete_link: what it did, or the refusal.
create function pg_temp.change(p_id text, p_title text default 'zz changed', p_tags text[] default '{}',
  p_description text default '') returns text language plpgsql as $$
begin
  perform public.update_link(('00000000-0000-0000-0000-00000000' || p_id)::uuid, p_title, 'wiki', 'fr',
    p_tags, p_description);
  return 'changed';
exception when others then
  return case sqlstate when 'P0001' then sqlerrm else sqlstate end;
end $$;
create function pg_temp.remove(p_id text) returns text language plpgsql as $$
begin
  perform public.delete_link(('00000000-0000-0000-0000-00000000' || p_id)::uuid);
  return 'deleted';
exception when others then
  return case sqlstate when 'P0001' then sqlerrm else sqlstate end;
end $$;
grant execute on function pg_temp.change(text, text, text[], text), pg_temp.remove(text) to anon, authenticated;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c5","role":"authenticated"}';
select is(
  pg_temp.change('5100', '  New   title ', array[' Boss ', 'BOSS', 'fight'], E' First\r\nsecond \n'),
  'changed', 'the author changes their link'
);
reset role;
select results_eq(
  $$select url, url_key, title, type::text, language::text, tags, description, created_at
    from private.links where id = '00000000-0000-0000-0000-000000005100'$$,
  $$values ('https://example.com/zz-c1-5100', md5(private.url_key('https://example.com/zz-c1-5100')),
    'New title', 'wiki', 'fr', array['boss', 'fight'], E'First\nsecond', timestamptz '2001-01-01')$$,
  'all five values are changed and cleaned; address, key and time of adding stay'
);
set local role authenticated;
select results_eq(
  $$select title from public.my_links() where game_slug = 'zz-c1-empty'$$,
  array['Removed', 'Newer', 'New title'],
  'a changed link keeps its place in the list'
);
select is(
  pg_temp.change('5100', repeat('é', 150),
    array(select repeat('é', 29) || n from generate_series(1, 5) n), repeat('é', 500)),
  'changed', 'a title of 150, five tags of 30 and a description of 500 characters are accepted'
);

reset role;
create temp table zz_before on commit drop as
  select * from private.links where id::text ~ '-000000005[123]00$';

set local role authenticated;
select is(
  array[
    pg_temp.change('5100', ''),
    pg_temp.change('5100', repeat('é', 151)),
    pg_temp.change('5100', p_tags => array['a', 'b', 'c', 'd', 'e', 'f']),
    pg_temp.change('5100', p_tags => array[repeat('é', 31)]),
    pg_temp.change('5100', p_tags => array['a,b']),
    pg_temp.change('5100', p_description => repeat('é', 501))
  ],
  array_fill('23514'::text, array[6]),
  'a change has the limits of a new link'
);
select is(
  array[pg_temp.change('5300'), pg_temp.remove('5300')],
  array['link_removed', 'link_removed'],
  'the author can neither change nor delete a removed link'
);
select is(
  array[pg_temp.change('9999'), pg_temp.remove('9999')],
  array['no_such_link', 'no_such_link'],
  'an unknown id is refused'
);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}';
select is(
  array[pg_temp.change('5100'), pg_temp.remove('5100'), pg_temp.change('5300'), pg_temp.remove('5300')],
  array_fill('no_such_link'::text, array[4]),
  'a member gets the same answer for the link of somebody else, removed or not, as for no link'
);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c4","role":"authenticated"}';
select is(
  array[pg_temp.change('5100'), pg_temp.remove('5100')],
  array['no_such_link', 'no_such_link'],
  'the admin cannot change or delete the link of somebody else this way'
);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select is(
  array[pg_temp.change('5100'), pg_temp.remove('5100')],
  array['42501', '42501'],
  'a joining person can change and delete nothing'
);
reset role;
update private.accounts set suspended_at = now(), suspension_reason = 'zz reason'
where user_id = '00000000-0000-0000-0000-0000000000c5';
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c5","role":"authenticated"}';
select is(
  array[pg_temp.change('5100'), pg_temp.remove('5100'), pg_temp.change('5300'), pg_temp.remove('5300')],
  array_fill('42501'::text, array[4]),
  'a suspended author can change and delete nothing'
);
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select is(
  array[pg_temp.change('5100'), pg_temp.remove('5100')],
  array['42501', '42501'],
  'a visitor can change and delete nothing'
);
reset role;
select results_eq(
  $$select * from private.links where id::text ~ '-000000005[123]00$' order by id$$,
  $$select * from zz_before order by id$$,
  'no refused call changes a row'
);

update private.accounts set suspended_at = null, suspension_reason = null
where user_id = '00000000-0000-0000-0000-0000000000c5';
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c5","role":"authenticated"}';
select is(
  array[pg_temp.remove('5100'), pg_temp.remove('5100')],
  array['deleted', 'no_such_link'],
  'the author deletes a link once; a second call is refused'
);
select results_eq(
  $$select title from public.my_links() where game_slug = 'zz-c1-empty'$$,
  array['Removed', 'Newer'],
  'the second call deleted nothing else, and the removed link stays'
);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}';
select results_eq(
  $$select outcome from public.add_link('zz-c1-empty', 'https://example.com/zz-c1-5100', 'zz title', 'article', 'en')$$,
  array['added'],
  'another member can add the address of a deleted link'
);

-- Removing and restoring (the admin): links of c5 and one of the admin in a game of their own

reset role;
insert into private.links (id, game_id, author_id, url, title, type, language, tags, created_at)
select ('00000000-0000-0000-0000-00000000' || v.id)::uuid, g.id,
  ('00000000-0000-0000-0000-0000000000' || v.author)::uuid,
  'https://example.com/zz-c1-' || v.id, v.title, 'article', 'en', v.tags, v.created
from (values
  ('6100', 'c5', 'Bad', '{zz-c1-bad}'::text[], timestamptz '2001-01-01'),
  ('6200', 'c5', 'Good', '{}', '2002-01-01'),
  ('6300', 'c4', 'Of the admin', '{}', '2000-01-01')
) v(id, author, title, tags, created)
join public.games g on g.slug = 'zz-c1-mod';

-- One call of admin_remove_link or admin_restore_link: what it did, or the refusal. A visitor has no
-- right to call them at all, so their refusal has no message of its own.
create function pg_temp.moderate(p_id text, p_reason text) returns text language plpgsql as $$
begin
  perform public.admin_remove_link(('00000000-0000-0000-0000-00000000' || p_id)::uuid, p_reason);
  return 'removed';
exception when others then
  return case when sqlstate = '42501' and sqlerrm <> 'not_admin' then sqlstate else sqlstate || ' ' || sqlerrm end;
end $$;
create function pg_temp.restore(p_id text) returns text language plpgsql as $$
begin
  perform public.admin_restore_link(('00000000-0000-0000-0000-00000000' || p_id)::uuid);
  return 'restored';
exception when others then
  return case when sqlstate = '42501' and sqlerrm <> 'not_admin' then sqlstate else sqlstate || ' ' || sqlerrm end;
end $$;
grant execute on function pg_temp.moderate(text, text), pg_temp.restore(text) to anon, authenticated;

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select is(
  array[pg_temp.moderate('6100', 'zz'), pg_temp.restore('6100')],
  array['42501', '42501'],
  'a visitor can neither remove nor restore'
);
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select is(
  array[pg_temp.moderate('6100', 'zz'), pg_temp.restore('6100')],
  array_fill('42501 not_admin'::text, array[2]),
  'a joining person can neither remove nor restore'
);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c5","role":"authenticated"}';
select is(
  array[pg_temp.moderate('6100', 'zz'), pg_temp.restore('6100')],
  array_fill('42501 not_admin'::text, array[2]),
  'a member can neither remove nor restore, also not an own link'
);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}';
select is(
  array[pg_temp.moderate('6100', 'zz'), pg_temp.restore('6100')],
  array_fill('42501 not_admin'::text, array[2]),
  'a suspended member can neither remove nor restore'
);

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c4","role":"authenticated"}';
select is(
  array[
    pg_temp.moderate('6100', ''),
    pg_temp.moderate('6100', E' \n\t '),
    pg_temp.moderate('6100', null),
    pg_temp.moderate('6100', repeat('é', 201))
  ],
  array_fill('23514 invalid_reason'::text, array[4]),
  'an empty, blank or missing reason and one of 201 characters are refused'
);
reset role;
select results_eq(
  $$select count(*)::int from private.links where id::text ~ '-000000006[123]00$' and removed_at is null$$,
  array[3],
  'no refused call removes a link'
);
set local role authenticated;
select is(pg_temp.moderate('6300', repeat('é', 200)), 'removed', 'the admin removes an own link, with 200 characters');
select is(pg_temp.moderate('6100', E'  Off \n  topic '), 'removed', 'the admin removes the link of a member');
reset role;
select results_eq(
  $$select removal_reason, removed_at from private.links where id = '00000000-0000-0000-0000-000000006100'$$,
  $$values ('Off topic', now())$$,
  'the reason is stored cleaned, with the time of the removal'
);
update private.links set removed_at = '2005-05-05' where id = '00000000-0000-0000-0000-000000006100';
set local role authenticated;
select is(pg_temp.moderate('6100', 'Another reason'), 'P0001 link_removed', 'a removed link cannot be removed again');
reset role;
select results_eq(
  $$select removal_reason, removed_at from private.links where id = '00000000-0000-0000-0000-000000006100'$$,
  $$values ('Off topic', timestamptz '2005-05-05')$$,
  'the second removal keeps the first reason and date'
);
set local role authenticated;
select is(
  array[pg_temp.moderate('9999', 'zz'), pg_temp.restore('9999')],
  array_fill('P0001 no_such_link'::text, array[2]),
  'an unknown id is refused'
);

-- What a removed link leaves behind

select results_eq(
  $$select title, removal_reason from public.game_links('zz-c1-mod') where removed_at is not null$$,
  $$values ('Bad', 'Off topic'), ('Of the admin', repeat('é', 200))$$,
  'the admin still sees the removed links, with their reasons'
);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}';
select results_eq(
  $$select title from public.game_links('zz-c1-mod')$$, array['Good'],
  'a member sees the removed links no more'
);
select results_eq(
  $$select outcome, link_id from public.add_link('zz-c1-mod', 'https://example.com/zz-c1-6100', 'zz', 'article', 'en')$$,
  $$values ('removed', null::uuid)$$,
  'a removed address cannot be added again'
);
select is_empty($$select 1 from public.link_tags() where tag = 'zz-c1-bad'$$, 'its tags are no longer in use');
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select results_eq(
  $$select title from public.game_links('zz-c1-mod')$$, array['Good'],
  'a visitor sees the removed links no more'
);
select results_eq(
  $$select links from public.link_counts() where slug = 'zz-c1-mod'$$, array[1::bigint],
  'removed links are not counted'
);
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c5","role":"authenticated"}';
select results_eq(
  $$select title, removal_reason from public.my_links() where game_slug = 'zz-c1-mod' and removed_at is not null$$,
  $$values ('Bad', 'Off topic')$$,
  'the author reads the reason among the own links'
);
select is(
  array[pg_temp.change('6100'), pg_temp.remove('6100')],
  array['link_removed', 'link_removed'],
  'the author can neither change nor delete it'
);

-- Restoring

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c4","role":"authenticated"}';
select is(
  array[pg_temp.restore('6100'), pg_temp.restore('6100'), pg_temp.restore('6200')],
  array['restored', 'P0001 no_such_link', 'P0001 no_such_link'],
  'the admin restores a link once; a visible link is not restored'
);
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select results_eq(
  $$select title, created_at, removed_at, removal_reason from public.game_links('zz-c1-mod')$$,
  $$values ('Good', timestamptz '2002-01-01', null::timestamptz, null::text),
    ('Bad', timestamptz '2001-01-01', null, null)$$,
  'the restored link is back in its old place, with its old time'
);
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c5","role":"authenticated"}';
select is(pg_temp.change('6100'), 'changed', 'its author can change it again');

-- A deleted account

reset role;
delete from auth.users where id = '00000000-0000-0000-0000-0000000000c5';
set local role anon;
select results_eq(
  $$select title, pseudonym from public.game_links('zz-c1-order')$$,
  $$values ('Second A', null::text), ('Second B', null::text), ('Oldest', null::text)$$,
  'the links of a deleted account stay, without a pseudonym'
);

select * from finish();
rollback;
