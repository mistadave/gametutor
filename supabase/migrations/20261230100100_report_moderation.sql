-- The admin decides about reports: dismiss one, or remove its link. A removal settles every open report
-- of the link, whether it starts at a report or on the page of the game. A restored link keeps them
-- settled.

create function private.settle_link_reports() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Maintenance without a signed-in actor settles them too, without a resolver.
  update private.link_reports set resolved_at = now(), resolver_id = (select auth.uid()), resolution = 'removed'
    where link_id = new.id and resolved_at is null;
  return new;
end $$;
revoke all on function private.settle_link_reports() from public, anon, authenticated, service_role;

create trigger settle_link_reports after update of removed_at on private.links
for each row when (old.removed_at is null and new.removed_at is not null)
execute function private.settle_link_reports();

-- Links that were removed before there was a trigger.
update private.link_reports r set resolved_at = now(), resolution = 'removed'
  from private.links l where l.id = r.link_id and l.removed_at is not null and r.resolved_at is null;

-- p_action is 'dismiss' or 'remove'; p_reason is for a removal only and is what the author reads.
-- Answers "dismissed", "removed", or "already_handled" when the report is no longer open.
create function public.admin_resolve_link_report(p_report_id uuid, p_action text, p_reason text default null)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  v_link uuid;
  v_game uuid;
begin
  -- Lock in the order of report_link: account, game, link, and then the report.
  perform 1 from auth.users u where u.id = uid for key share;
  perform 1 from private.accounts a where a.user_id = uid for share;
  if not (select private.is_admin()) then
    raise exception using errcode = '42501', message = 'not_allowed';
  end if;
  if p_action is null or p_action not in ('dismiss', 'remove') then
    raise exception using errcode = '22023', message = 'invalid_action';
  end if;

  select l.id, l.game_id into v_link, v_game
    from private.link_reports r join private.links l on l.id = r.link_id where r.id = p_report_id;
  perform 1 from public.games g where g.id = v_game for share;
  -- After these locks no other decision or removal is under way, so the report's state is final.
  perform 1 from private.links l where l.id = v_link for no key update;
  perform 1 from private.link_reports r where r.id = p_report_id and r.resolved_at is null for update;
  if not found then return 'already_handled'; end if;

  if p_action = 'remove' then
    -- Checks the reason; the triggers write the audit and settle the reports.
    perform public.admin_remove_link(v_link, p_reason);
    return 'removed';
  end if;
  update private.link_reports set resolved_at = now(), resolver_id = uid, resolution = 'dismissed'
    where id = p_report_id;
  return 'dismissed';
end $$;

-- New functions are taken away from public only by default, so every role is named here.
revoke all on function public.admin_resolve_link_report(uuid, text, text)
  from public, anon, authenticated, service_role;
grant execute on function public.admin_resolve_link_report(uuid, text, text) to authenticated;
