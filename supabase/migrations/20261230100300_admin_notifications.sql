-- Notifications: each new report and each new game proposal leaves one event for the worker that tells
-- the admin. The event is written in the transaction of the creation itself, so it exists exactly when
-- the item does. It names the item only, no text a member wrote and no member. Items that are older than
-- this migration get none. The queue of the admin stays the authoritative list.

create table private.admin_notifications (
  id            uuid primary key default gen_random_uuid(),
  kind          text not null check (kind in ('link_report', 'game_proposal')),
  -- The report id or the game id. No foreign key: a sent or pending event outlives its item.
  source_id     uuid not null,
  created_at    timestamptz not null default now(),
  due_at        timestamptz not null default now(),
  -- Delivery: "pending" and "retry" wait for a worker, "delivered" and "failed" are final.
  state         text not null default 'pending' check (state in ('pending', 'retry', 'delivered', 'failed')),
  attempts      integer not null default 0,
  -- The lease of the worker that is sending the event.
  claim_id      uuid,
  claimed_until timestamptz,
  unique (kind, source_id),
  check ((claim_id is null) = (claimed_until is null))
);
create index on private.admin_notifications (due_at) where state in ('pending', 'retry');
alter table private.admin_notifications enable row level security;
revoke all on private.admin_notifications from public, anon, authenticated, service_role;

-- The arguments are the kind and the column of the new row that identifies the item.
create function private.enqueue_admin_notification() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into private.admin_notifications (kind, source_id)
  values (tg_argv[0], (to_jsonb(new) ->> tg_argv[1])::uuid)
  on conflict (kind, source_id) do nothing;
  return new;
end $$;
revoke all on function private.enqueue_admin_notification() from public, anon, authenticated, service_role;

create trigger enqueue_admin_notification after insert on private.link_reports
for each row execute function private.enqueue_admin_notification('link_report', 'id');

create trigger enqueue_admin_notification after insert on private.game_proposals
for each row execute function private.enqueue_admin_notification('game_proposal', 'game_id');
