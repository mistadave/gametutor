create table private.link_votes (
  link_id uuid not null references private.links on delete cascade,
  voter_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default statement_timestamp(),
  primary key (link_id, voter_id)
);
create index on private.link_votes (voter_id);
alter table private.link_votes enable row level security;
revoke all on private.link_votes from public, anon, authenticated, service_role;

create function public.set_link_vote(p_id uuid, p_voted boolean)
returns table (upvotes bigint, voted boolean)
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  author uuid;
  removed timestamptz;
begin
  perform 1 from private.accounts a
    where a.user_id = uid and a.joined_at is not null and a.suspended_at is null for share;
  if not found or p_voted is null then raise exception using errcode = '42501', message = 'not_allowed'; end if;

  -- Serialize changes on this link so each request counts all earlier committed votes.
  select l.author_id, l.removed_at into author, removed
    from private.links l join public.games g on g.id = l.game_id and g.status = 'approved'
    where l.id = p_id for no key update of l for share of g;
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

drop function public.game_links(text);
create function public.game_links(p_slug text)
returns table (id uuid, url text, title text, type public.link_type, language public.link_language,
  tags text[], description text, pseudonym text, created_at timestamptz, removed_at timestamptz,
  removal_reason text, upvotes bigint, voted boolean, can_vote boolean)
language sql stable security definer set search_path = '' as $$
  select l.id, l.url, l.title, l.type, l.language, l.tags, l.description, p.pseudonym,
         l.created_at, l.removed_at, l.removal_reason, votes.total, votes.mine,
         (select private.is_member()) and l.removed_at is null
           and l.author_id is distinct from (select auth.uid())
  from private.links l
  join public.games g on g.id = l.game_id and g.status = 'approved'
  left join public.profiles p on p.id = l.author_id
  cross join lateral (
    select count(*) as total, coalesce(bool_or(v.voter_id = (select auth.uid())), false) as mine
    from private.link_votes v where v.link_id = l.id
  ) votes
  where g.slug = p_slug and (l.removed_at is null or (select private.is_admin()))
  order by votes.total desc, l.created_at desc, l.id
$$;

drop function public.my_links();
create function public.my_links()
returns table (id uuid, url text, title text, type public.link_type, language public.link_language,
  tags text[], description text, pseudonym text, created_at timestamptz, removed_at timestamptz,
  removal_reason text, game_slug text, game_name text, upvotes bigint, voted boolean, can_vote boolean)
language sql stable security definer set search_path = '' as $$
  select l.id, l.url, l.title, l.type, l.language, l.tags, l.description, p.pseudonym,
         l.created_at, l.removed_at, l.removal_reason, g.slug, g.name,
         (select count(*) from private.link_votes v where v.link_id = l.id), false, false
  from private.links l
  join public.games g on g.id = l.game_id
  left join public.profiles p on p.id = l.author_id
  where l.author_id = (select auth.uid())
  order by l.created_at desc, l.id
$$;

revoke all on function public.set_link_vote(uuid, boolean), public.game_links(text), public.my_links()
  from public, anon, authenticated, service_role;
grant execute on function public.game_links(text) to anon, authenticated;
grant execute on function public.my_links(), public.set_link_vote(uuid, boolean) to authenticated;
