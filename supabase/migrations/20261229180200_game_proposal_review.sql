create function public.my_game_proposals()
returns table (
  game_id uuid, slug text, name text, status public.game_status,
  created_at timestamptz, reviewed_at timestamptz, rejection_reason text
)
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
begin
  if not exists (select 1 from private.accounts a where a.user_id = uid and a.joined_at is not null) then
    raise exception using errcode = '42501', message = 'not_allowed';
  end if;
  return query select g.id, g.slug, g.name, g.status, g.created_at, p.reviewed_at, p.rejection_reason
    from private.game_proposals p join public.games g on g.id = p.game_id
    where p.proposer_id = uid
    order by g.created_at desc, g.id;
end $$;

create function public.admin_pending_game_proposals()
returns table (
  game_id uuid, qid text, name text, main_genre public.genre, extra_genres public.genre[],
  platforms public.platform[], created_at timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (select private.is_admin()) then
    raise exception using errcode = '42501', message = 'not_allowed';
  end if;
  return query select g.id, g.provider_id, g.name, g.main_genre, g.extra_genres, g.platforms, g.created_at
    from private.game_proposals p join public.games g on g.id = p.game_id
    where g.status = 'proposed'
    order by g.created_at, g.id;
end $$;

create function public.admin_review_game_proposal(p_id uuid, p_approve boolean, p_reason text default null)
returns public.game_status
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  current_status public.game_status;
  next_status public.game_status;
  reason text := regexp_replace(p_reason, '^\s+|\s+$', '', 'g');
begin
  perform 1 from auth.users u where u.id = uid for key share;
  perform 1 from private.accounts a where a.user_id = uid and a.role = 'admin'
    and a.joined_at is not null and a.suspended_at is null for share;
  if not found then
    raise exception using errcode = '42501', message = 'not_allowed';
  end if;
  if p_approve is null
    or (p_approve and p_reason is not null)
    or (not p_approve and (reason is null or length(reason) not between 1 and 200)) then
    raise exception using errcode = '23514', message = 'invalid_reason';
  end if;

  select g.status into current_status
    from private.game_proposals p join public.games g on g.id = p.game_id
    where g.id = p_id for update of g;
  if not found or current_status <> 'proposed' then
    raise exception using errcode = 'PT409', message = 'proposal_already_decided';
  end if;

  next_status := case when p_approve then 'approved' else 'rejected' end;
  update public.games set status = next_status where id = p_id;
  update private.game_proposals
    set reviewed_at = statement_timestamp(), reviewer_id = uid, rejection_reason = reason
    where game_id = p_id;
  return next_status;
end $$;

revoke all on function public.my_game_proposals(), public.admin_pending_game_proposals(),
  public.admin_review_game_proposal(uuid, boolean, text) from public, anon, authenticated, service_role;
grant execute on function public.my_game_proposals(), public.admin_pending_game_proposals(),
  public.admin_review_game_proposal(uuid, boolean, text) to authenticated;
