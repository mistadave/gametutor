-- Reports: a member tells the admin that a tutorial link is bad. The link stays listed until the admin acts.
-- The table has no grant and no policy: members write through report_link, the admin reads through
-- admin_open_link_reports. A report without resolved_at is open; a member has one open report per link.

create type public.report_reason as enum ('broken', 'wrong_game', 'spam', 'breaks_guidelines', 'other');

create table private.link_reports (
  id          uuid primary key default gen_random_uuid(),
  link_id     uuid not null references private.links on delete cascade,
  reporter_id uuid references auth.users on delete set null,
  reason      public.report_reason not null,
  note        text constraint link_reports_note check (char_length(note) between 1 and 500),
  created_at  timestamptz not null default now(),
  resolved_at timestamptz,
  resolver_id uuid references auth.users on delete set null,
  resolution  text check (resolution in ('dismissed', 'removed')),
  check ((resolved_at is null) = (resolution is null))
);
create unique index link_reports_open on private.link_reports (link_id, reporter_id) where resolved_at is null;
create index on private.link_reports (link_id);
create index on private.link_reports (reporter_id);
create index on private.link_reports (resolver_id);
alter table private.link_reports enable row level security;
revoke all on private.link_reports from public, anon, authenticated, service_role;

-- Answers "reported", or "already_reported" with the open report this member made before.
create function public.report_link(p_link_id uuid, p_reason public.report_reason, p_note text default null)
returns table (outcome text, report_id uuid)
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  v_game uuid;
  v_removed timestamptz;
  v_note text := nullif(regexp_replace(replace(p_note, E'\r\n', E'\n'), '^\s+|\s+$', '', 'g'), '');
begin
  -- Lock in the same order as account removal. The account lock makes a suspension wait for this call.
  perform 1 from auth.users u where u.id = uid for key share;
  perform 1 from private.accounts a
    where a.user_id = uid and a.joined_at is not null and a.guidelines_accepted_at is not null
      and a.suspended_at is null for share;
  if not found then raise exception using errcode = '42501', message = 'not_allowed'; end if;

  -- The game first, then the link. The share lock makes a removal wait, and this call see a finished one.
  select l.game_id into v_game from private.links l where l.id = p_link_id;
  perform 1 from public.games g where g.id = v_game and g.status = 'approved' for share;
  if not found then raise exception using errcode = 'P0001', message = 'no_such_link'; end if;
  select l.removed_at into v_removed from private.links l where l.id = p_link_id for share;
  if not found then raise exception using errcode = 'P0001', message = 'no_such_link'; end if;
  if v_removed is not null then raise exception using errcode = 'P0001', message = 'link_removed'; end if;

  loop
    insert into private.link_reports (link_id, reporter_id, reason, note)
    values (p_link_id, uid, p_reason, v_note)
    on conflict (link_id, reporter_id) where resolved_at is null do nothing
    returning id into report_id;
    if found then outcome := 'reported'; return next; return; end if;
    select r.id into report_id from private.link_reports r
      where r.link_id = p_link_id and r.reporter_id = uid and r.resolved_at is null;
    -- Not found: it was resolved between the two statements, so try again.
    continue when not found;
    outcome := 'already_reported';
    return next;
    return;
  end loop;
end $$;

-- The open reports, the oldest first, without who reported.
create function public.admin_open_link_reports()
returns table (report_id uuid, link_id uuid, link_title text, game_name text,
  reason public.report_reason, note text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (select private.is_admin()) then
    raise exception using errcode = '42501', message = 'not_allowed';
  end if;
  return query select r.id, l.id, l.title, g.name, r.reason, r.note, r.created_at
    from private.link_reports r
    join private.links l on l.id = r.link_id
    join public.games g on g.id = l.game_id
    where r.resolved_at is null
    order by r.created_at, r.id;
end $$;

-- New functions are taken away from public only by default, so every role is named here.
revoke all on function public.report_link(uuid, public.report_reason, text), public.admin_open_link_reports()
  from public, anon, authenticated, service_role;
grant execute on function public.report_link(uuid, public.report_reason, text), public.admin_open_link_reports()
  to authenticated;
