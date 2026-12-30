-- Version 3 of the user guidelines, which add reports and hidden games: a person who joins accepts this
-- one. The body is that of 20261228180000_guidelines_v2.sql but for the number, and "create or replace"
-- keeps the rights. A person who has joined returns before the version is looked at, so the earlier
-- version stays stored and they are not asked again. The app sends the number from
-- src/app/core/guidelines.ts.
create or replace function public.join_portal(p_pseudonym text, p_guidelines_version integer) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); name text := btrim(normalize(p_pseudonym, NFC));
begin
  if uid is null then raise exception using errcode = '42501', message = 'not_signed_in'; end if;
  perform 1 from auth.users where id = uid for update;          -- serialises against removal
  if not found then raise exception using errcode = 'P0001', message = 'account_removed'; end if;
  if exists (select 1 from public.profiles where id = uid and pseudonym is not null) then return; end if;
  if p_guidelines_version is distinct from 3 then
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
