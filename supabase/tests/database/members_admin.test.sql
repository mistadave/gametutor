-- Member administration through the same authenticated role as the browser.
-- The temporary fixtures and their changes are rolled back at the end.
begin;
set local time zone 'UTC';
create extension if not exists pgtap with schema extensions;
select plan(38);

-- b1 is joining, b2 is a member, b3 is suspended, b4 is the active admin, b5 is an
-- unfinished admin created by the setup command, and b6 is an open invite.
insert into auth.users (instance_id, id, aud, role, email, invited_at)
select '00000000-0000-0000-0000-000000000000', ('00000000-0000-0000-0000-0000000000' || suffix)::uuid,
  'authenticated', 'authenticated', 'zz-' || suffix || '@example.com', '2000-01-01 00:00:00+00'
from unnest(array['b1', 'b2', 'b3', 'b4', 'b5', 'b6']) suffix;

update auth.users set recovery_sent_at = '2003-01-01 00:00:00+00'
where id = '00000000-0000-0000-0000-0000000000b2';
update public.profiles set pseudonym = 'zz-role-' || right(id::text, 2)
where id in ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000b3',
  '00000000-0000-0000-0000-0000000000b4');
insert into private.accounts (user_id, role, joined_at, suspended_at, suspension_reason)
values
  ('00000000-0000-0000-0000-0000000000b2', 'member', '2002-01-01 00:00:00+00', null, null),
  ('00000000-0000-0000-0000-0000000000b3', 'member', '2002-01-01 00:00:00+00', '2004-01-01 00:00:00+00', 'Fixture reason'),
  ('00000000-0000-0000-0000-0000000000b4', 'admin', '2002-01-01 00:00:00+00', null, null),
  ('00000000-0000-0000-0000-0000000000b5', 'admin', null, null, null);

create temporary table admin_operations (name text, statement text);
insert into admin_operations values
  ('list', $$select * from public.admin_list_accounts()$$),
  ('suspend', $$select public.admin_suspend('00000000-0000-0000-0000-0000000000b2', 'Test')$$),
  ('reinstate', $$select public.admin_reinstate('00000000-0000-0000-0000-0000000000b3')$$),
  ('remove invite', $$select public.admin_remove_invite('00000000-0000-0000-0000-0000000000b6')$$);
grant select on admin_operations to anon, authenticated;

set local role anon;
select throws_ok(statement, '42501', null, 'a visitor cannot ' || name) from admin_operations;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}';
select throws_ok(statement, '42501', 'not_admin', 'a joining account cannot ' || name) from admin_operations;

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}';
select throws_ok(statement, '42501', 'not_admin', 'a member cannot ' || name) from admin_operations;

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b3","role":"authenticated"}';
select throws_ok(statement, '42501', 'not_admin', 'a suspended member cannot ' || name) from admin_operations;

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b4","role":"authenticated"}';
select results_eq(
  $$select right(user_id::text, 2), email, pseudonym, role, joined_at::date,
      link_sent_at::date, suspended_at::date, suspension_reason
    from public.admin_list_accounts()
    where user_id in ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000b2',
      '00000000-0000-0000-0000-0000000000b3', '00000000-0000-0000-0000-0000000000b4',
      '00000000-0000-0000-0000-0000000000b5', '00000000-0000-0000-0000-0000000000b6')
    order by user_id$$,
  $$values
    ('b1', 'zz-b1@example.com', null, 'member', null::date, date '2000-01-01', null::date, null),
    ('b2', 'zz-b2@example.com', 'zz-role-b2', 'member', date '2002-01-01', date '2003-01-01', null, null),
    ('b3', 'zz-b3@example.com', 'zz-role-b3', 'member', date '2002-01-01', date '2000-01-01', date '2004-01-01', 'Fixture reason'),
    ('b4', 'zz-b4@example.com', 'zz-role-b4', 'admin', date '2002-01-01', date '2000-01-01', null, null),
    ('b5', 'zz-b5@example.com', null, 'admin', null, date '2000-01-01', null, null),
    ('b6', 'zz-b6@example.com', null, 'member', null, date '2000-01-01', null, null)$$,
  'the admin sees each fixture once with its details and the latest link date'
);

select throws_ok(
  $$select public.admin_suspend('00000000-0000-0000-0000-0000000000b2', E' \t\n ')$$,
  '23514', 'invalid_reason', 'whitespace alone is not a reason'
);
select throws_ok(
  $$select public.admin_suspend('00000000-0000-0000-0000-0000000000b2', null)$$,
  '23514', 'invalid_reason', 'a reason is required'
);
select throws_ok(
  $$select public.admin_suspend('00000000-0000-0000-0000-0000000000b2', repeat('é', 201))$$,
  '23514', 'invalid_reason', 'a reason cannot exceed 200 characters'
);
select lives_ok(
  $$select public.admin_suspend('00000000-0000-0000-0000-0000000000b2', repeat('é', 200))$$,
  '200 characters are accepted even when they take more bytes'
);
select lives_ok(
  $$select public.admin_suspend('00000000-0000-0000-0000-0000000000b2', E'  Test \t\n reason  ')$$,
  'the admin can suspend a member'
);
select results_eq(
  $$select suspended_at is not null, suspension_reason from public.admin_list_accounts()
    where user_id = '00000000-0000-0000-0000-0000000000b2'$$,
  $$values (true, 'Test reason')$$,
  'the list shows when the suspension began and the reason with whitespace collapsed'
);
select throws_ok(
  $$select public.admin_suspend('00000000-0000-0000-0000-0000000000b1', 'Test')$$,
  'P0001', 'no_such_member', 'an unfinished account cannot be suspended'
);
select throws_ok(
  $$select public.admin_suspend('00000000-0000-0000-0000-0000000000b4', 'Test')$$,
  'P0001', 'no_such_member', 'the admin cannot suspend themselves'
);

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}';
select throws_ok(
  $$select public.change_pseudonym('zz-admin-test-b2')$$,
  '42501', 'not_allowed', 'the existing member session can no longer change pseudonym'
);
select results_eq($$select suspension_reason from public.my_account()$$,
  array['Test reason'], 'the existing member session sees its suspension reason');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b4","role":"authenticated"}';
select lives_ok($$select public.admin_reinstate('00000000-0000-0000-0000-0000000000b2')$$,
  'the admin can reinstate a member');
select results_eq(
  $$select suspended_at is null, suspension_reason is null from public.admin_list_accounts()
    where user_id = '00000000-0000-0000-0000-0000000000b2'$$,
  $$values (true, true)$$,
  'reinstatement clears the suspension time and reason'
);
select throws_ok($$select public.admin_reinstate('00000000-0000-0000-0000-0000000000b1')$$,
  'P0001', 'no_such_member', 'an unfinished account cannot be reinstated');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}';
select lives_ok($$select public.change_pseudonym('zz-admin-test-b2')$$,
  'the same member session can change pseudonym again');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b4","role":"authenticated"}';
select lives_ok($$select public.admin_remove_invite('00000000-0000-0000-0000-0000000000b6')$$,
  'the admin can remove an open invite');
select lives_ok($$select public.admin_remove_invite('00000000-0000-0000-0000-0000000000b5')$$,
  'the admin can remove an invite mistakenly given the admin role');
select lives_ok($$select public.admin_remove_invite('00000000-0000-0000-0000-0000000000b6')$$,
  'removing an absent invite is a no-op');
select throws_ok($$select public.admin_remove_invite('00000000-0000-0000-0000-0000000000b2')$$,
  '23514', 'already_joined', 'a joined member cannot be removed through this function');

reset role;
select is_empty(
  $$select id from auth.users where id in ('00000000-0000-0000-0000-0000000000b5', '00000000-0000-0000-0000-0000000000b6')$$,
  'removing the invites deletes the corresponding users');
select is_empty(
  $$select id from public.profiles where id in ('00000000-0000-0000-0000-0000000000b5', '00000000-0000-0000-0000-0000000000b6')$$,
  'removing the invites deletes the corresponding profiles');
select is_empty(
  $$select user_id from private.accounts where user_id in ('00000000-0000-0000-0000-0000000000b5', '00000000-0000-0000-0000-0000000000b6')$$,
  'removing the invites deletes the corresponding private accounts');

select * from finish();
rollback;
