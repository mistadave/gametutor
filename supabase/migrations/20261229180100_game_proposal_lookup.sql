create function public.game_proposal_lookup(p_qids text[])
returns table (qid text, status public.game_status)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (select private.is_member()) then
    raise exception using errcode = '42501', message = 'not_allowed';
  end if;
  if p_qids is null or cardinality(p_qids) > 12 or exists (
    select 1 from unnest(p_qids) as ids(qid)
    where ids.qid is null or ids.qid !~ '^Q[1-9][0-9]*$' or length(ids.qid) > 100
  ) then
    raise exception using errcode = '22023', message = 'invalid_qids';
  end if;
  return query select g.provider_id, g.status from public.games g
    where g.provider = 'wikidata' and g.provider_id = any (p_qids);
end $$;

revoke all on function public.game_proposal_lookup(text[]) from public, anon, authenticated, service_role;
grant execute on function public.game_proposal_lookup(text[]) to authenticated;
