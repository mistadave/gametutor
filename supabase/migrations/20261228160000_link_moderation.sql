-- Removing and restoring links, for the admin only. A removed link stays in the table with its reason:
-- the functions of the links hide it from everybody but its author and the admin, and its address
-- stays taken. Who removed it is not stored; there is one admin.
-- Each function changes the row in one statement that names the state it expects, so of two calls at
-- the same moment one counts.

create function public.admin_remove_link(p_id uuid, p_reason text) returns void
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
  update private.links set removed_at = now(), removal_reason = reason
   where id = p_id and removed_at is null;
  if not found then
    if exists (select 1 from private.links where id = p_id) then
      raise exception using errcode = 'P0001', message = 'link_removed';
    end if;
    raise exception using errcode = 'P0001', message = 'no_such_link';
  end if;
end $$;

create function public.admin_restore_link(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception using errcode = '42501', message = 'not_admin';
  end if;
  update private.links set removed_at = null, removal_reason = null
   where id = p_id and removed_at is not null;
  if not found then
    raise exception using errcode = 'P0001', message = 'no_such_link';
  end if;
end $$;

-- New functions are taken away from public only by default, so every role is named here.
revoke all on function public.admin_remove_link(uuid, text), public.admin_restore_link(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.admin_remove_link(uuid, text), public.admin_restore_link(uuid) to authenticated;
