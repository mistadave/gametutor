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

-- An account holds ten names at most: without a limit one member could reserve every name there is.
-- A name the account holds already can always be taken back. The callers lock the account's row, so
-- two calls of one account cannot both take the tenth place. The rights of the function stay.
create or replace function private.claim_pseudonym(p_user uuid, p_name text) returns void
language plpgsql security definer set search_path = '' as $$
declare k text := private.pseudonym_key(p_name); owner uuid;
begin
  if k in (select private.pseudonym_key(r) from unnest(array['admin','administrator','moderator','gametutor']) r) then
    raise exception using errcode = '23505', message = 'pseudonym_taken';
  end if;
  if not exists (select 1 from private.pseudonym_claims c where c.key = k and c.user_id = p_user)
     and (select count(*) from private.pseudonym_claims c where c.user_id = p_user) >= 10 then
    raise exception using errcode = '23514', message = 'too_many_pseudonyms';
  end if;
  insert into private.pseudonym_claims (key, user_id) values (k, p_user) on conflict (key) do nothing;
  select c.user_id into owner from private.pseudonym_claims c where c.key = k;
  if owner is distinct from p_user then
    raise exception using errcode = '23505', message = 'pseudonym_taken';
  end if;
end $$;
