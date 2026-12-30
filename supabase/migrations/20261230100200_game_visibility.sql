-- Hidden games: the admin takes an approved game out of the public catalogue and can show it again.
-- The flag is apart from the proposal status, so the game stays reserved, and its links and votes stay.
-- Every public read and every contribution leaves a hidden game out, also for the admin; the admin
-- reads it through the functions at the end.

alter table public.games add column is_hidden boolean not null default false;

alter policy "Anyone can read approved games" on public.games
  using (status = 'approved' and not is_hidden);

create or replace function public.game_links(p_slug text)
returns table (id uuid, url text, title text, type public.link_type, language public.link_language,
  tags text[], description text, pseudonym text, created_at timestamptz, removed_at timestamptz,
  removal_reason text, upvotes bigint, voted boolean, can_vote boolean)
language sql stable security definer set search_path = '' as $$
  select l.id, l.url, l.title, l.type, l.language, l.tags, l.description, p.pseudonym,
         l.created_at, l.removed_at, l.removal_reason, votes.total, votes.mine,
         (select private.is_member()) and l.removed_at is null
           and l.author_id is distinct from (select auth.uid())
  from private.links l
  join public.games g on g.id = l.game_id and g.status = 'approved' and not g.is_hidden
  left join public.profiles p on p.id = l.author_id
  cross join lateral (
    select count(*) as total, coalesce(bool_or(v.voter_id = (select auth.uid())), false) as mine
    from private.link_votes v where v.link_id = l.id
  ) votes
  where g.slug = p_slug and (l.removed_at is null or (select private.is_admin()))
  order by votes.total desc, l.created_at desc, l.id
$$;

create or replace function public.link_counts() returns table (slug text, links bigint)
language sql stable security definer set search_path = '' as $$
  select g.slug, count(*)
  from public.games g
  join private.links l on l.game_id = g.id and l.removed_at is null
  where g.status = 'approved' and not g.is_hidden
  group by g.slug
$$;

create or replace function public.link_tags() returns table (tag text, uses bigint)
language sql stable security definer set search_path = '' as $$
  select t.tag, count(*)
  from public.games g
  join private.links l on l.game_id = g.id and l.removed_at is null
  cross join lateral unnest(l.tags) as t(tag)
  where g.status = 'approved' and not g.is_hidden
  group by t.tag
  order by count(*) desc, t.tag
$$;

create or replace function public.game_link_rankings() returns table (slug text, popular bigint, trending bigint)
language sql stable security definer set search_path = '' as $$
  with visible as (
    select l.id, l.game_id, l.created_at from private.links l
    join public.games g on g.id = l.game_id and g.status = 'approved' and not g.is_hidden
    where l.removed_at is null
  ), link_scores as (
    select game_id, count(*) as recent_links from visible
    where created_at >= statement_timestamp() - interval '30 days'
    group by game_id
  ), vote_scores as (
    select l.game_id, count(*) as total,
      count(*) filter (where v.created_at >= statement_timestamp() - interval '30 days') as recent_votes
    from visible l join private.link_votes v on v.link_id = l.id
    group by l.game_id
  )
  select g.slug, coalesce(v.total, 0), coalesce(v.recent_votes, 0) + coalesce(l.recent_links, 0)
  from public.games g
  left join vote_scores v on v.game_id = g.id
  left join link_scores l on l.game_id = g.id
  where g.status = 'approved' and not g.is_hidden
$$;

-- The writes lock the game before the link and share the lock, so hiding waits for a contribution under
-- way, and a contribution that waited for hiding sees it and is refused.

create or replace function public.add_link(p_slug text, p_url text, p_title text, p_type public.link_type,
  p_language public.link_language, p_tags text[] default '{}', p_description text default '')
returns table (outcome text, link_id uuid, link_title text)
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  v_game uuid;
  v_admin boolean;
  v_added_at timestamptz;
  v_removed timestamptz;
  v_url text := regexp_replace(p_url, '^\s+|\s+$', '', 'g');
  v_title text := btrim(regexp_replace(p_title, '\s+', ' ', 'g'));
  v_description text := nullif(regexp_replace(replace(p_description, E'\r\n', E'\n'), '^\s+|\s+$', '', 'g'), '');
begin
  -- Serialize adds by account and leave suspension and role changes waiting until the add finishes.
  select a.role = 'admin' into v_admin from private.accounts a
    where a.user_id = uid and a.joined_at is not null and a.suspended_at is null for no key update;
  if not found then raise exception using errcode = '42501', message = 'not_allowed'; end if;
  select g.id into v_game from public.games g
    where g.slug = p_slug and g.status = 'approved' and not g.is_hidden for share;
  if not found then raise exception using errcode = 'P0001', message = 'no_such_game'; end if;
  loop
    insert into private.links (game_id, author_id, url, title, type, language, tags, description)
    values (v_game, uid, v_url, v_title, p_type, p_language, private.clean_tags(p_tags), v_description)
    on conflict (game_id, url_key) do nothing
    returning id into link_id;
    if found then
      if not v_admin then
        v_added_at := clock_timestamp();
        delete from private.link_submissions s
          where s.author_id = uid and s.added_at <= v_added_at - interval '1 hour';
        if (select count(*) from private.link_submissions s where s.author_id = uid) >= 10 then
          raise sqlstate 'PT429' using message = 'link_rate_limit';
        end if;
        insert into private.link_submissions (author_id, added_at) values (uid, v_added_at);
      end if;
      outcome := 'added';
      link_title := v_title;
      return next;
      return;
    end if;
    select l.id, l.title, l.removed_at into link_id, link_title, v_removed
      from private.links l where l.game_id = v_game and l.url_key = md5(private.url_key(v_url));
    -- Not found: its author deleted it between the two statements, so try again.
    continue when not found;
    outcome := case when v_removed is null then 'listed' else 'removed' end;
    if outcome = 'removed' and not v_admin then link_id := null; link_title := null; end if;
    return next;
    return;
  end loop;
end $$;

create or replace function public.set_link_vote(p_id uuid, p_voted boolean)
returns table (upvotes bigint, voted boolean)
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  v_game uuid;
  author uuid;
  removed timestamptz;
begin
  perform 1 from private.accounts a
    where a.user_id = uid and a.joined_at is not null and a.suspended_at is null for share;
  if not found or p_voted is null then raise exception using errcode = '42501', message = 'not_allowed'; end if;

  select l.game_id into v_game from private.links l where l.id = p_id;
  perform 1 from public.games g where g.id = v_game and g.status = 'approved' and not g.is_hidden for share;
  if not found then raise exception using errcode = 'P0001', message = 'no_such_link'; end if;
  -- Serialize changes on this link so each request counts all earlier committed votes.
  select l.author_id, l.removed_at into author, removed
    from private.links l where l.id = p_id for no key update;
  if not found then raise exception using errcode = 'P0001', message = 'no_such_link'; end if;
  if removed is not null then raise exception using errcode = 'P0001', message = 'link_removed'; end if;
  if author = uid then raise exception using errcode = '42501', message = 'not_allowed'; end if;

  if p_voted then
    insert into private.link_votes (link_id, voter_id, created_at) values (p_id, uid, clock_timestamp())
      on conflict do nothing;
  else
    delete from private.link_votes v where v.link_id = p_id and v.voter_id = uid;
  end if;
  return query select count(*), p_voted from private.link_votes v where v.link_id = p_id;
end $$;

create or replace function public.report_link(p_link_id uuid, p_reason public.report_reason, p_note text default null)
returns table (outcome text, report_id uuid)
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  v_game uuid;
  v_removed timestamptz;
  v_note text := nullif(regexp_replace(replace(p_note, E'\r\n', E'\n'), '^\s+|\s+$', '', 'g'), '');
begin
  -- Lock in the same order as account removal. The account lock makes a suspension wait for this call.
  perform 1 from auth.users u where u.id = uid for key share;
  perform 1 from private.accounts a
    where a.user_id = uid and a.joined_at is not null and a.guidelines_accepted_at is not null
      and a.suspended_at is null for share;
  if not found then raise exception using errcode = '42501', message = 'not_allowed'; end if;

  -- The game first, then the link. The share lock makes a removal wait, and this call see a finished one.
  select l.game_id into v_game from private.links l where l.id = p_link_id;
  perform 1 from public.games g where g.id = v_game and g.status = 'approved' and not g.is_hidden for share;
  if not found then raise exception using errcode = 'P0001', message = 'no_such_link'; end if;
  select l.removed_at into v_removed from private.links l where l.id = p_link_id for share;
  if not found then raise exception using errcode = 'P0001', message = 'no_such_link'; end if;
  if v_removed is not null then raise exception using errcode = 'P0001', message = 'link_removed'; end if;

  loop
    insert into private.link_reports (link_id, reporter_id, reason, note)
    values (p_link_id, uid, p_reason, v_note)
    on conflict (link_id, reporter_id) where resolved_at is null do nothing
    returning id into report_id;
    if found then outcome := 'reported'; return next; return; end if;
    select r.id into report_id from private.link_reports r
      where r.link_id = p_link_id and r.reporter_id = uid and r.resolved_at is null;
    -- Not found: it was resolved between the two statements, so try again.
    continue when not found;
    outcome := 'already_reported';
    return next;
    return;
  end loop;
end $$;

-- The hidden games, with the columns of the catalogue and the id that admin_set_game_hidden takes.
create function public.admin_hidden_games()
returns table (id uuid, slug text, name text, main_genre public.genre, extra_genres public.genre[],
  platforms public.platform[], provider text, provider_id text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (select private.is_admin()) then
    raise exception using errcode = '42501', message = 'not_allowed';
  end if;
  return query select g.id, g.slug, g.name, g.main_genre, g.extra_genres, g.platforms, g.provider, g.provider_id
    from public.games g
    where g.status = 'approved' and g.is_hidden
    order by g.name, g.slug;
end $$;

-- One hidden game, or no row. admin_hidden_games refuses everybody but the admin.
create function public.admin_hidden_game(p_slug text)
returns table (id uuid, slug text, name text, main_genre public.genre, extra_genres public.genre[],
  platforms public.platform[], provider text, provider_id text)
language sql stable security definer set search_path = '' as $$
  select * from public.admin_hidden_games() h where h.slug = p_slug
$$;

-- The links of a hidden game in the shape of game_links, removed ones too. Nobody can vote on them.
create function public.admin_hidden_game_links(p_slug text)
returns table (id uuid, url text, title text, type public.link_type, language public.link_language,
  tags text[], description text, pseudonym text, created_at timestamptz, removed_at timestamptz,
  removal_reason text, upvotes bigint, voted boolean, can_vote boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (select private.is_admin()) then
    raise exception using errcode = '42501', message = 'not_allowed';
  end if;
  return query
    select l.id, l.url, l.title, l.type, l.language, l.tags, l.description, p.pseudonym,
           l.created_at, l.removed_at, l.removal_reason, votes.total, votes.mine, false
    from private.links l
    join public.games g on g.id = l.game_id and g.status = 'approved' and g.is_hidden
    left join public.profiles p on p.id = l.author_id
    cross join lateral (
      select count(*) as total, coalesce(bool_or(v.voter_id = (select auth.uid())), false) as mine
      from private.link_votes v where v.link_id = l.id
    ) votes
    where g.slug = p_slug
    order by votes.total desc, l.created_at desc, l.id;
end $$;

-- Sets the chosen state, so repeating a call changes nothing.
create function public.admin_set_game_hidden(p_id uuid, p_hidden boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
begin
  -- Lock the account before the game, as the contributions do.
  perform 1 from auth.users u where u.id = uid for key share;
  perform 1 from private.accounts a where a.user_id = uid for share;
  if not (select private.is_admin()) then
    raise exception using errcode = '42501', message = 'not_allowed';
  end if;
  update public.games g set is_hidden = p_hidden where g.id = p_id and g.status = 'approved';
  if not found then raise exception using errcode = 'P0001', message = 'no_such_game'; end if;
end $$;

-- New functions are taken away from public only by default, so every role is named here.
revoke all on function public.admin_hidden_games(), public.admin_hidden_game(text),
  public.admin_hidden_game_links(text), public.admin_set_game_hidden(uuid, boolean)
  from public, anon, authenticated, service_role;
grant execute on function public.admin_hidden_games(), public.admin_hidden_game(text),
  public.admin_hidden_game_links(text), public.admin_set_game_hidden(uuid, boolean) to authenticated;
