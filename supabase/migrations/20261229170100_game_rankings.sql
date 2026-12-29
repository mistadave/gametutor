-- Each visible recent link contributes once, independently of the votes it received.
create function public.game_link_rankings() returns table (slug text, popular bigint, trending bigint)
language sql stable security definer set search_path = '' as $$
  with visible as (
    select l.id, l.game_id, l.created_at from private.links l
    join public.games g on g.id = l.game_id and g.status = 'approved'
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
  where g.status = 'approved'
$$;

revoke all on function public.game_link_rankings() from public, anon, authenticated, service_role;
grant execute on function public.game_link_rankings() to anon, authenticated;
