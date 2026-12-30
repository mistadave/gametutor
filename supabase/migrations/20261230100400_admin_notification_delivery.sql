-- Delivery of the notification events, for the worker with the service role only. A claim leases events
-- to one worker for five minutes; an event whose lease runs out is offered again. Delivery is therefore
-- at least once: a message that was sent but not finished in time is sent again. All times are those of
-- the database.

-- Up to p_limit due events, between 1 and 20, the longest due first. Events that another call is taking
-- at the same moment are skipped, not waited for. attempt counts the claims of the event, this one
-- included; the worker decides when to give up.
create function public.claim_admin_notifications(p_limit integer)
returns table (id uuid, claim_id uuid, kind text, attempt integer)
language sql security definer set search_path = '' as $$
  with due as materialized (
    select n.id from private.admin_notifications n
    where n.state in ('pending', 'retry') and n.due_at <= now()
      and (n.claimed_until is null or n.claimed_until <= now())
    order by n.due_at, n.created_at, n.id
    limit least(greatest(p_limit, 1), 20)
    for update skip locked
  )
  update private.admin_notifications n
    set claim_id = gen_random_uuid(), claimed_until = now() + interval '5 minutes', attempts = n.attempts + 1
    from due where n.id = due.id
    returning n.id, n.claim_id, n.kind, n.attempts
$$;

-- p_result is 'delivered', 'retry' or 'failed'. A retry is due after p_retry_after_seconds, between a
-- second and a day, or after a minute. Answers false, and changes nothing, when the claim is not the
-- current one of the event or its lease has run out.
create function public.finish_admin_notification(
  p_id uuid, p_claim_id uuid, p_result text, p_retry_after_seconds integer default null
)
returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_result is null or p_result not in ('delivered', 'retry', 'failed') then
    raise exception using errcode = '22023', message = 'invalid_result';
  end if;
  update private.admin_notifications n
    set state = p_result, claim_id = null, claimed_until = null,
      due_at = case when p_result = 'retry'
        then now() + make_interval(secs => least(greatest(coalesce(p_retry_after_seconds, 60), 1), 86400))
        else n.due_at end
    where n.id = p_id and n.claim_id = p_claim_id and n.claimed_until > now();
  return found;
end $$;

-- New functions are taken away from public only by default, so every role is named here.
revoke all on function public.claim_admin_notifications(integer),
  public.finish_admin_notification(uuid, uuid, text, integer)
  from public, anon, authenticated, service_role;
grant execute on function public.claim_admin_notifications(integer),
  public.finish_admin_notification(uuid, uuid, text, integer)
  to service_role;
