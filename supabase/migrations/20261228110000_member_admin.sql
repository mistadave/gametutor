-- Member administration. Every entry point checks the caller's current account in the database.

create function public.admin_list_accounts()
returns table (user_id uuid, email text, pseudonym text, role text, joined_at timestamptz,
               link_sent_at timestamptz, suspended_at timestamptz, suspension_reason text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception using errcode = '42501', message = 'not_admin';
  end if;
  return query
    select u.id, u.email::text, p.pseudonym, coalesce(a.role, 'member'), a.joined_at,
           greatest(u.confirmation_sent_at, u.recovery_sent_at, u.invited_at),
           a.suspended_at, a.suspension_reason
    from auth.users u
    left join private.accounts a on a.user_id = u.id
    left join public.profiles p on p.id = u.id;
end $$;

create function public.admin_suspend(p_user uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare reason text;
begin
  if not private.is_admin() then
    raise exception using errcode = '42501', message = 'not_admin';
  end if;
  reason := btrim(regexp_replace(p_reason, '\s+', ' ', 'g'));
  if reason is null or char_length(reason) not between 1 and 200 then
    raise exception using errcode = '23514', message = 'invalid_reason';
  end if;
  update private.accounts set suspended_at = now(), suspension_reason = reason
   where user_id = p_user and joined_at is not null and role <> 'admin';
  if not found then
    raise exception using errcode = 'P0001', message = 'no_such_member';
  end if;
end $$;

create function public.admin_reinstate(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception using errcode = '42501', message = 'not_admin';
  end if;
  update private.accounts set suspended_at = null, suspension_reason = null
   where user_id = p_user and joined_at is not null;
  if not found then
    raise exception using errcode = 'P0001', message = 'no_such_member';
  end if;
end $$;

create function public.admin_remove_invite(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception using errcode = '42501', message = 'not_admin';
  end if;
  -- join_portal holds the same lock until it has stored the pseudonym and finished joining.
  perform 1 from auth.users where id = p_user for update;
  if not found then return; end if;
  if exists (select 1 from public.profiles where id = p_user and pseudonym is not null) then
    raise exception using errcode = '23514', message = 'already_joined';
  end if;
  delete from auth.users where id = p_user;
end $$;

revoke all on function public.admin_list_accounts(), public.admin_suspend(uuid, text),
  public.admin_reinstate(uuid), public.admin_remove_invite(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.admin_list_accounts(), public.admin_suspend(uuid, text),
  public.admin_reinstate(uuid), public.admin_remove_invite(uuid) to authenticated;
