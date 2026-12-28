-- My links: what a member may read, change and delete of their own.
-- Both writes name id, author and "not removed" in the one statement that changes the row, so a removal
-- by the admin cannot slip in between. An own removed link answers "link_removed"; everything else,
-- also the link of somebody else, answers "no_such_link". The address has no parameter and never changes.

-- The own links of all games, newest first, then by id. Also for a suspended member.
create function public.my_links()
returns table (id uuid, url text, title text, type public.link_type, language public.link_language,
  tags text[], description text, pseudonym text, created_at timestamptz, removed_at timestamptz, removal_reason text,
  game_slug text, game_name text)
language sql stable security definer set search_path = '' as $$
  select l.id, l.url, l.title, l.type, l.language, l.tags, l.description, p.pseudonym,
         l.created_at, l.removed_at, l.removal_reason, g.slug, g.name
  from private.links l
  join public.games g on g.id = l.game_id
  left join public.profiles p on p.id = l.author_id
  where l.author_id = (select auth.uid())
  order by l.created_at desc, l.id
$$;

-- The values are cleaned as in add_link, and the checks of the table hold.
create function public.update_link(p_id uuid, p_title text, p_type public.link_type,
  p_language public.link_language, p_tags text[], p_description text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
begin
  -- The lock makes a suspension wait for this call, and this call see a finished suspension.
  perform 1 from private.accounts a
    where a.user_id = uid and a.joined_at is not null and a.suspended_at is null for share;
  if not found then raise exception using errcode = '42501', message = 'not_allowed'; end if;
  update private.links l set
      title = btrim(regexp_replace(p_title, '\s+', ' ', 'g')),
      type = p_type,
      language = p_language,
      tags = private.clean_tags(p_tags),
      description = nullif(regexp_replace(replace(p_description, E'\r\n', E'\n'), '^\s+|\s+$', '', 'g'), '')
    where l.id = p_id and l.author_id = uid and l.removed_at is null;
  if not found then
    if exists (select 1 from private.links l where l.id = p_id and l.author_id = uid) then
      raise exception using errcode = 'P0001', message = 'link_removed';
    end if;
    raise exception using errcode = 'P0001', message = 'no_such_link';
  end if;
end $$;

create function public.delete_link(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
begin
  perform 1 from private.accounts a
    where a.user_id = uid and a.joined_at is not null and a.suspended_at is null for share;
  if not found then raise exception using errcode = '42501', message = 'not_allowed'; end if;
  delete from private.links l where l.id = p_id and l.author_id = uid and l.removed_at is null;
  if not found then
    if exists (select 1 from private.links l where l.id = p_id and l.author_id = uid) then
      raise exception using errcode = 'P0001', message = 'link_removed';
    end if;
    raise exception using errcode = 'P0001', message = 'no_such_link';
  end if;
end $$;

-- New functions are taken away from public only by default, so every role is named here.
revoke all on function public.my_links(),
  public.update_link(uuid, text, public.link_type, public.link_language, text[], text), public.delete_link(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.my_links(),
  public.update_link(uuid, text, public.link_type, public.link_language, text[], text), public.delete_link(uuid)
  to authenticated;
