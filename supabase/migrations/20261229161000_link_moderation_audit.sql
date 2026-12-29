-- Keep the moderation history even after a link, game or admin account is deleted.
create table private.link_moderation_audit (
  id bigint generated always as identity primary key,
  link_id uuid not null,
  game_slug text not null,
  link_title text not null,
  admin_id uuid not null,
  admin_pseudonym text,
  action text not null check (action in ('removed', 'restored')),
  reason text,
  occurred_at timestamptz not null default clock_timestamp(),
  check ((action = 'removed') = (reason is not null))
);
create index on private.link_moderation_audit (link_id, id);
alter table private.link_moderation_audit enable row level security;
revoke all on private.link_moderation_audit from public, anon, authenticated, service_role;

create function private.log_link_moderation() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := (select auth.uid());
begin
  -- The RPCs authorize the actor before editing the row. Keep their JWT identity even if the
  -- actor's role changed meanwhile. Maintenance without a signed-in actor is outside this log.
  if actor is null then return new; end if;
  insert into private.link_moderation_audit (link_id, game_slug, link_title, admin_id,
    admin_pseudonym, action, reason)
  values (new.id, (select g.slug from public.games g where g.id = new.game_id), new.title, actor,
    (select p.pseudonym from public.profiles p where p.id = actor),
    case when new.removed_at is null then 'restored' else 'removed' end, new.removal_reason);
  return new;
end $$;
revoke all on function private.log_link_moderation() from public, anon, authenticated, service_role;

create trigger log_link_moderation after update of removed_at on private.links
for each row when ((old.removed_at is null) <> (new.removed_at is null))
execute function private.log_link_moderation();
