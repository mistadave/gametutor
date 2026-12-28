-- Tutorials: the table with its rules, and the functions that read and add links.
-- The table has no grant at all and no policy: every read and every write goes through the functions
-- below, so the rules of an address, of a duplicate and of a removed link hold for everybody.
-- "Same address" is the stored key url_key: scheme, case of the host, a leading www., a default port,
-- a trailing slash and the parameters utm_*, si, fbclid and gclid do not count; every other parameter
-- and the fragment do. All forms of one YouTube video are the video, all forms of one YouTube playlist
-- are the playlist; music.youtube.com and youtube-nocookie.com are addresses of their own.

create type public.link_type as enum ('video', 'article', 'wiki', 'forum', 'tool', 'other');
create type public.link_language as enum ('de', 'en', 'fr', 'it', 'other');

-- The key of an address. Immutable, so a generated column may use it; md5() keeps the index small.
create function private.url_key(p_url text) returns text
language plpgsql immutable strict parallel safe set search_path = '' as $$
declare
  m text[] := regexp_match(p_url, '^(https?)://([^/?#]*)([^?#]*)(\?[^#]*)?(#.*)?$', 'i');
  host text; path text; query text; video text; playlist text;
begin
  if m is null then return p_url; end if;
  host := regexp_replace(lower(m[2]), case when lower(m[1]) = 'http' then ':(80)?$' else ':(443)?$' end, '');
  host := regexp_replace(host, '^www\.', '');
  path := m[3];
  query := coalesce(substr(m[4], 2), '');
  if host = 'youtu.be' then
    video := substring(path from '^/([A-Za-z0-9_-]{11})/?$');
  elsif host in ('youtube.com', 'm.youtube.com') then
    -- The video is asked first, so a list beside a video counts as little as every other parameter.
    video := case when path ~ '^/watch/?$'
      then substring(query from '(?:^|&)v=([A-Za-z0-9_-]{11})(?:&|$)')
      else substring(path from '^/(?:shorts|live|embed)/([A-Za-z0-9_-]{11})/?$') end;
    if video is null and path ~ '^/playlist/?$' then
      playlist := substring(query from '(?:^|&)list=([A-Za-z0-9_-]+)(?:&|$)');
    end if;
  end if;
  if video is not null then return 'youtube:' || video; end if;
  if playlist is not null then return 'youtube:playlist:' || playlist; end if;
  select string_agg(part, '&' order by n) into query
    from unnest(string_to_array(query, '&')) with ordinality t(part, n)
    where part <> '' and lower(split_part(part, '=', 1)) !~ '^(utm_.*|si|fbclid|gclid)$';
  return host || regexp_replace(path, '/+$', '') || coalesce('?' || query, '') || coalesce(nullif(m[5], '#'), '');
end $$;

-- Tags are stored cleaned: trimmed, one space inside, lower case, NFC, no empty tag, no duplicate, in the order given.
create function private.clean_tags(p_tags text[]) returns text[]
language sql immutable set search_path = '' as $$
  select coalesce(array_agg(tag order by first), '{}')
  from (select tag, min(n) as first
        from (select lower(btrim(regexp_replace(normalize(t, NFC), '\s+', ' ', 'g'))) as tag, n
              from unnest(p_tags) with ordinality u(t, n)) s
        where tag <> '' group by tag) d
$$;

create function private.tags_ok(p_tags text[]) returns boolean
language sql immutable strict set search_path = '' as $$
  select cardinality(p_tags) <= 5 and array_position(p_tags, null) is null
    and not exists (select 1 from unnest(p_tags) t where char_length(t) not between 1 and 30 or t ~ ',')
$$;

create table private.links (
  id             uuid primary key default gen_random_uuid(),
  game_id        uuid not null references public.games,
  author_id      uuid references auth.users on delete set null,   -- the link stays, its author is gone
  url            text not null constraint links_url check (char_length(url) <= 2000 and url !~ '[[:cntrl:]]'
    and url ~* '^https?://([^/?#@:\s\\%<>^|\[\]]+|\[[0-9a-f:.]+\])(:([0-9]{1,4}|[1-5][0-9]{4}|6[0-4][0-9]{3}|65[0-4][0-9]{2}|655[0-2][0-9]|6553[0-5]))?([/?#][^\s\\]*)?$'),
  url_key        text not null generated always as (md5(private.url_key(url))) stored,
  title          text not null constraint links_title check (char_length(title) between 1 and 150),
  type           public.link_type not null,
  language       public.link_language not null,
  tags           text[] not null default '{}' constraint links_tags check (private.tags_ok(tags)),
  description    text constraint links_description check (char_length(description) between 1 and 500),
  created_at     timestamptz not null default now(),
  removed_at     timestamptz,
  removal_reason text,
  -- One address per game, also when the first link was removed: a removed address stays removed.
  constraint links_one_per_game unique (game_id, url_key),
  constraint links_removal check ((removed_at is null) = (removal_reason is null)
    and (removal_reason is null or char_length(removal_reason) between 1 and 200))
);
create index on private.links (author_id);
alter table private.links enable row level security;
revoke all on table private.links from public, anon, authenticated;

-- The links of one approved game, newest first, then by id. Removed ones only for the admin.
create function public.game_links(p_slug text)
returns table (id uuid, url text, title text, type public.link_type, language public.link_language,
  tags text[], description text, pseudonym text, created_at timestamptz, removed_at timestamptz, removal_reason text)
language sql stable security definer set search_path = '' as $$
  select l.id, l.url, l.title, l.type, l.language, l.tags, l.description, p.pseudonym,
         l.created_at, l.removed_at, l.removal_reason
  from private.links l
  join public.games g on g.id = l.game_id and g.status = 'approved'
  left join public.profiles p on p.id = l.author_id
  where g.slug = p_slug and (l.removed_at is null or private.is_admin())
  order by l.created_at desc, l.id
$$;

-- Visible links per approved game. A game without any has no row.
create function public.link_counts() returns table (slug text, links bigint)
language sql stable security definer set search_path = '' as $$
  select g.slug, count(*)
  from public.games g
  join private.links l on l.game_id = g.id and l.removed_at is null
  where g.status = 'approved'
  group by g.slug
$$;

-- Tags of the visible links of approved games, most used first, then by tag.
create function public.link_tags() returns table (tag text, uses bigint)
language sql stable security definer set search_path = '' as $$
  select t.tag, count(*)
  from public.games g
  join private.links l on l.game_id = g.id and l.removed_at is null
  cross join lateral unnest(l.tags) as t(tag)
  where g.status = 'approved'
  group by t.tag
  order by count(*) desc, t.tag
$$;

-- A member adds a link. The same address in the same game answers "listed", or "removed" when the
-- admin removed it; the title of a removed link stays hidden from members. The unique constraint and
-- "on conflict do nothing" decide, so two members at the same moment give one "added" and one "listed".
create function public.add_link(p_slug text, p_url text, p_title text, p_type public.link_type,
  p_language public.link_language, p_tags text[] default '{}', p_description text default '')
returns table (outcome text, link_id uuid, link_title text)
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  v_game uuid;
  v_removed timestamptz;
  v_url text := regexp_replace(p_url, '^\s+|\s+$', '', 'g');
  v_title text := btrim(regexp_replace(p_title, '\s+', ' ', 'g'));
  v_description text := nullif(regexp_replace(replace(p_description, E'\r\n', E'\n'), '^\s+|\s+$', '', 'g'), '');
begin
  -- The lock makes a suspension wait for this call, and this call see a finished suspension.
  perform 1 from private.accounts a
    where a.user_id = uid and a.joined_at is not null and a.suspended_at is null for share;
  if not found then raise exception using errcode = '42501', message = 'not_allowed'; end if;
  select g.id into v_game from public.games g where g.slug = p_slug and g.status = 'approved';
  if not found then raise exception using errcode = 'P0001', message = 'no_such_game'; end if;
  loop
    insert into private.links (game_id, author_id, url, title, type, language, tags, description)
    values (v_game, uid, v_url, v_title, p_type, p_language, private.clean_tags(p_tags), v_description)
    on conflict (game_id, url_key) do nothing
    returning id into link_id;
    if found then outcome := 'added'; link_title := v_title; return next; return; end if;
    select l.id, l.title, l.removed_at into link_id, link_title, v_removed
      from private.links l where l.game_id = v_game and l.url_key = md5(private.url_key(v_url));
    -- Not found: its author deleted it between the two statements, so try again.
    continue when not found;
    outcome := case when v_removed is null then 'listed' else 'removed' end;
    if outcome = 'removed' and not private.is_admin() then link_id := null; link_title := null; end if;
    return next;
    return;
  end loop;
end $$;

-- New functions are taken away from public only by default, so every role is named here.
revoke all on function public.game_links(text), public.link_counts(), public.link_tags(),
  public.add_link(text, text, text, public.link_type, public.link_language, text[], text)
  from public, anon, authenticated, service_role;
revoke all on function private.url_key(text), private.clean_tags(text[]), private.tags_ok(text[])
  from public, anon, authenticated, service_role;
grant execute on function public.game_links(text), public.link_counts() to anon, authenticated;
grant execute on function public.link_tags(),
  public.add_link(text, text, text, public.link_type, public.link_language, text[], text) to authenticated;
