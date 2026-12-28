-- For the admin command, which must not make an existing member an admin without saying so: the role
-- of the account with this address, and null without an account. It changes nothing.
create function public.account_role(p_email text) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(a.role, 'member')
  from auth.users u
  left join private.accounts a on a.user_id = u.id
  where u.email = lower(p_email)
$$;
revoke all on function public.account_role(text) from public, anon, authenticated, service_role;
grant execute on function public.account_role(text) to service_role;
