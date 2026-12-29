begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000e1', 'zz-audit-first@example.com'),
  ('00000000-0000-0000-0000-0000000000e2', 'zz-audit-second@example.com'),
  ('00000000-0000-0000-0000-0000000000e3', 'zz-audit-member@example.com');
update public.profiles set pseudonym = 'Audit-' || right(id::text, 2)
where id in ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000e2');
insert into private.accounts (user_id, role, joined_at) values
  ('00000000-0000-0000-0000-0000000000e1', 'admin', now()),
  ('00000000-0000-0000-0000-0000000000e2', 'admin', now()),
  ('00000000-0000-0000-0000-0000000000e3', 'member', now());
insert into public.games (slug, name, provider, provider_id, status)
values ('zz-audit', 'Audit game', 'test', 'audit-game', 'approved');
insert into private.links (id, game_id, author_id, url, title, type, language)
select '00000000-0000-0000-0000-0000000000ea', id, '00000000-0000-0000-0000-0000000000e3',
  'https://example.com/audit', 'Audit guide', 'article', 'en'
from public.games where slug = 'zz-audit';

select table_privs_are('private', 'link_moderation_audit', 'anon', '{}', 'visitors have no audit access');
select table_privs_are('private', 'link_moderation_audit', 'authenticated', '{}', 'signed-in clients have no audit access');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000e3","role":"authenticated"}';
select throws_ok(
  $$select public.admin_remove_link('00000000-0000-0000-0000-0000000000ea', 'Wrong game')$$,
  '42501', 'not_admin', 'a member cannot remove a link');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}';
select public.admin_remove_link('00000000-0000-0000-0000-0000000000ea', 'Wrong game');
select throws_ok(
  $$select public.admin_remove_link('00000000-0000-0000-0000-0000000000ea', 'Another reason')$$,
  'P0001', 'link_removed', 'a repeated removal is rejected');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000e2","role":"authenticated"}';
select public.admin_restore_link('00000000-0000-0000-0000-0000000000ea');

reset role;
select results_eq(
  $$select action, admin_id, admin_pseudonym, game_slug, link_title, reason
    from private.link_moderation_audit where link_id = '00000000-0000-0000-0000-0000000000ea' order by id$$,
  $$values
    ('removed', '00000000-0000-0000-0000-0000000000e1'::uuid, 'Audit-e1', 'zz-audit', 'Audit guide', 'Wrong game'),
    ('restored', '00000000-0000-0000-0000-0000000000e2'::uuid, 'Audit-e2', 'zz-audit', 'Audit guide', null)$$,
  'the log has exactly the two successful actions and identifies each admin');
delete from private.links where id = '00000000-0000-0000-0000-0000000000ea';
delete from auth.users where id = '00000000-0000-0000-0000-0000000000e1';
select is(
  (select admin_pseudonym from private.link_moderation_audit
    where link_id = '00000000-0000-0000-0000-0000000000ea' and action = 'removed'),
  'Audit-e1', 'the log survives deletion of the link and the acting admin');

select * from finish();
rollback;
