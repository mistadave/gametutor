create table private.game_proposals (
  game_id uuid primary key references public.games on delete cascade,
  proposer_id uuid references auth.users on delete set null,
  reviewed_at timestamptz,
  reviewer_id uuid references auth.users on delete set null,
  rejection_reason text
);
create index on private.game_proposals (proposer_id);
create index on private.game_proposals (reviewer_id);
alter table private.game_proposals enable row level security;
revoke all on private.game_proposals from public, anon, authenticated, service_role;

create function public.submit_game_proposal(
  p_actor uuid, p_qid text, p_name text, p_main_genre public.genre,
  p_extra_genres public.genre[], p_platforms public.platform[]
)
returns table (game_id uuid, status public.game_status, submitted boolean)
language plpgsql security definer set search_path = '' as $$
declare
  game_slug text;
  slug_stem text;
  slug_suffix text;
  attempt integer := 0;
  inserted_id uuid;
  violated_constraint text;
begin
  -- Lock in the same order as account removal.
  perform 1 from auth.users u where u.id = p_actor for key share;
  perform 1 from private.accounts a where a.user_id = p_actor
    and a.joined_at is not null and a.suspended_at is null for share;
  if not found then
    raise exception using errcode = '42501', message = 'not_allowed';
  end if;
  if p_qid is null or p_qid !~ '^Q[1-9][0-9]*$' or length(p_qid) > 100 then
    raise exception using errcode = '22023', message = 'invalid_qid';
  end if;

  slug_stem := trim(both '-' from regexp_replace(lower(p_name collate "C"), '[^a-z0-9]+', '-', 'g'));
  if slug_stem = '' then slug_stem := 'game'; end if;

  loop
    slug_suffix := '-' || lower(p_qid) || case when attempt = 0 then '' else '-' || attempt end;
    game_slug := rtrim(left(slug_stem, 120 - length(slug_suffix)), '-') || slug_suffix;
    begin
      insert into public.games as g
        (slug, name, main_genre, extra_genres, platforms, provider, provider_id, status)
      values
        (game_slug, p_name, p_main_genre, p_extra_genres, p_platforms, 'wikidata', p_qid, 'proposed')
      on conflict (provider, provider_id) do nothing
      returning g.id into inserted_id;

      if inserted_id is not null then
        insert into private.game_proposals (game_id, proposer_id) values (inserted_id, p_actor);
        return query select inserted_id, 'proposed'::public.game_status, true;
        return;
      end if;
    exception when unique_violation then
      get stacked diagnostics violated_constraint = constraint_name;
      if violated_constraint <> 'games_slug_key' then raise; end if;
    end;

    return query select null::uuid, g.status, false
      from public.games g where g.provider = 'wikidata' and g.provider_id = p_qid;
    if found then return; end if;

    attempt := attempt + 1;
  end loop;
end $$;

revoke all on function public.submit_game_proposal(uuid, text, text, public.genre, public.genre[], public.platform[])
  from public, anon, authenticated, service_role;
grant execute on function public.submit_game_proposal(uuid, text, text, public.genre, public.genre[], public.platform[])
  to service_role;
