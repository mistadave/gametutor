-- Count successful submissions across games, even after the author deletes a link.
create table private.link_submissions (
  author_id uuid not null references private.accounts (user_id) on delete cascade,
  added_at timestamptz not null
);
create index on private.link_submissions (author_id, added_at);
alter table private.link_submissions enable row level security;
revoke all on private.link_submissions from public, anon, authenticated, service_role;

-- Carry recent links across the upgrade, including links already removed by moderation.
insert into private.link_submissions (author_id, added_at)
select l.author_id, l.created_at
from private.links l
join private.accounts a on a.user_id = l.author_id
where a.role <> 'admin' and l.created_at > statement_timestamp() - interval '1 hour';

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
  select g.id into v_game from public.games g where g.slug = p_slug and g.status = 'approved';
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
