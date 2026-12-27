-- Accounts by invitation: pseudonyms, joining, the admin role, no email and a fixed login.
-- Members get no insert, update or delete grant on any table: all writes go through the functions below.
-- "Joined" means a pseudonym and joined_at are set. The schema "private" is not exposed to the Data API.

create schema private;

create table public.profiles (
  id        uuid primary key references auth.users on delete cascade,
  pseudonym text check (
    pseudonym = normalize(pseudonym, NFC)
    and pseudonym ~ '^[A-Za-z0-9ÄÖÜẞÀÂÆÇÉÈÊËÎÏÔŒÙÛŸäöüßàâæçéèêëîïôœùûÿ][A-Za-z0-9ÄÖÜẞÀÂÆÇÉÈÊËÎÏÔŒÙÛŸäöüßàâæçéèêëîïôœùûÿ_-]{2,23}$'
  )
);
create table private.accounts (
  user_id                uuid primary key references auth.users on delete cascade,
  role                   text not null default 'member' check (role in ('member', 'admin')),
  guidelines_version     integer,
  guidelines_accepted_at timestamptz,
  joined_at              timestamptz,
  suspended_at           timestamptz,
  suspension_reason      text,
  check ((suspended_at is null) = (suspension_reason is null)),
  check (suspension_reason is null or (char_length(btrim(suspension_reason)) between 1 and 200))
);
create table private.pseudonym_claims (
  key        text primary key,
  user_id    uuid references auth.users on delete set null,   -- stays reserved after deletion
  claimed_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
alter table private.accounts enable row level security;
alter table private.pseudonym_claims enable row level security;
revoke all on public.profiles, private.accounts, private.pseudonym_claims from public, anon, authenticated;
grant select on public.profiles to authenticated;
create policy "Read own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));

create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin insert into public.profiles (id) values (new.id); return new; end $$;
revoke all on function private.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- ignores case, accents, umlauts, _ and -; 0 = o; 1, i, l are equal
create function private.pseudonym_key(p text) returns text
language sql immutable strict parallel safe set search_path = '' as $$
  select translate(
    replace(replace(replace(lower(normalize(p, NFC)), 'ß', 'ss'), 'æ', 'ae'), 'œ', 'oe'),
    'äàâçéèêëîïôöùûüÿ01l_-',
    'aaaceeeeiioouuuyoii')
$$;

create function private.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.accounts
    where user_id = (select auth.uid()) and role = 'admin' and joined_at is not null and suspended_at is null)
$$;

create function private.is_member() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.accounts
    where user_id = (select auth.uid()) and joined_at is not null and suspended_at is null)
$$;

create function private.claim_pseudonym(p_user uuid, p_name text) returns void
language plpgsql security definer set search_path = '' as $$
declare k text := private.pseudonym_key(p_name); owner uuid;
begin
  if k in (select private.pseudonym_key(r) from unnest(array['admin','administrator','moderator','gametutor']) r) then
    raise exception using errcode = '23505', message = 'pseudonym_taken';
  end if;
  insert into private.pseudonym_claims (key, user_id) values (k, p_user) on conflict (key) do nothing;
  select c.user_id into owner from private.pseudonym_claims c where c.key = k;
  if owner is distinct from p_user then
    raise exception using errcode = '23505', message = 'pseudonym_taken';
  end if;
end $$;

create function public.join_portal(p_pseudonym text, p_guidelines_version integer) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); name text := btrim(normalize(p_pseudonym, NFC));
begin
  if uid is null then raise exception using errcode = '42501', message = 'not_signed_in'; end if;
  perform 1 from auth.users where id = uid for update;          -- serialises against removal
  if not found then raise exception using errcode = 'P0001', message = 'account_removed'; end if;
  if exists (select 1 from public.profiles where id = uid and pseudonym is not null) then return; end if;
  if p_guidelines_version is distinct from 1 then
    raise exception using errcode = '23514', message = 'guidelines_not_accepted';
  end if;
  update public.profiles set pseudonym = name where id = uid;
  perform private.claim_pseudonym(uid, name);
  insert into private.accounts (user_id, guidelines_version, guidelines_accepted_at, joined_at)
  values (uid, p_guidelines_version, now(), now())
  on conflict (user_id) do update
    set guidelines_version = excluded.guidelines_version,
        guidelines_accepted_at = excluded.guidelines_accepted_at, joined_at = excluded.joined_at;
end $$;

create function public.change_pseudonym(p_pseudonym text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); name text := btrim(normalize(p_pseudonym, NFC));
begin
  perform 1 from private.accounts
    where user_id = uid and joined_at is not null and suspended_at is null for update;
  if not found then raise exception using errcode = '42501', message = 'not_allowed'; end if;
  update public.profiles set pseudonym = name where id = uid;
  perform private.claim_pseudonym(uid, name);
end $$;

create function public.my_account() returns table (joined boolean, pseudonym text, is_admin boolean, suspension_reason text)
language sql stable security definer set search_path = '' as $$
  select a.joined_at is not null, p.pseudonym, private.is_admin(), a.suspension_reason
  from auth.users u
  left join private.accounts a on a.user_id = u.id
  left join public.profiles p on p.id = u.id
  where u.id = (select auth.uid())
$$;

-- Returns whether the account has joined. It never lifts a suspension.
create function public.set_admin(p_user uuid) returns boolean
language sql security definer set search_path = '' as $$
  insert into private.accounts (user_id, role) values (p_user, 'admin')
  on conflict (user_id) do update set role = 'admin'
  returning joined_at is not null
$$;

-- New functions are taken away from public only by default, so every role is named here.
revoke all on function public.join_portal(text, integer), public.change_pseudonym(text), public.my_account(),
  public.set_admin(uuid) from public, anon, authenticated, service_role;
revoke all on function private.pseudonym_key(text), private.is_admin(), private.is_member(),
  private.claim_pseudonym(uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.join_portal(text, integer), public.change_pseudonym(text), public.my_account()
  to authenticated;
grant execute on function public.set_admin(uuid) to service_role;

-- The portal sends no email. As the "send email" hook this error rolls the whole request back,
-- so nobody can replace the admin's link through the public endpoints.
create function private.refuse_email(event jsonb) returns jsonb language sql stable set search_path = '' as
$$ select jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'This portal sends no email')) $$;
revoke all on function private.refuse_email(jsonb) from public, anon, authenticated;
grant usage on schema private to supabase_auth_admin;
grant execute on function private.refuse_email(jsonb) to supabase_auth_admin;

-- A second layer for the email address, and the only one for the phone number.
create function private.freeze_login() returns trigger language plpgsql set search_path = '' as $$
begin raise exception 'email and phone cannot be changed' using errcode = '42501'; end $$;
revoke all on function private.freeze_login() from public, anon, authenticated;
grant execute on function private.freeze_login() to supabase_auth_admin;
create trigger freeze_login before update on auth.users for each row
  when (old.email is distinct from new.email
     or coalesce(old.email_change, '') is distinct from coalesce(new.email_change, '')
     or old.phone is distinct from new.phone
     or coalesce(old.phone_change, '') is distinct from coalesce(new.phone_change, ''))
  execute function private.freeze_login();
