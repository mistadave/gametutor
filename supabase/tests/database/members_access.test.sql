-- Who can read and change accounts, and who can call which function. The browser talks to the Data API
-- with a public key, so these rules are the only protection the data has.
-- Everything, fixtures included, is rolled back at the end.
begin;
create extension if not exists pgtap with schema extensions;
select plan(51);

-- People: a1 is joining, a2 a member, a3 a member who gets suspended, a4 the admin, a5 has only been
-- named admin and has not joined.
insert into auth.users (instance_id, id, aud, role, email)
select '00000000-0000-0000-0000-000000000000', ('00000000-0000-0000-0000-0000000000' || n)::uuid,
  'authenticated', 'authenticated', 'zz-' || n || '@example.com'
from unnest(array['a1', 'a2', 'a3', 'a4', 'a5']) n;

select results_eq(
  $$select count(*)::int from public.profiles where id::text ~ '-0000000000a[1-5]$'$$,
  array[5],
  'every new account gets its profile row'
);

-- The tables themselves

select ok(
  (select relrowsecurity from pg_class where oid = t::regclass),
  'row level security is on for ' || t
)
from unnest(array['public.profiles', 'private.accounts', 'private.pseudonym_claims']) t;

select table_privs_are('public', 'profiles', 'anon', array[]::text[], 'anon has no right on profiles');
select table_privs_are('public', 'profiles', 'authenticated', array['SELECT'], 'authenticated may only select profiles');
select table_privs_are('private', 'accounts', 'anon', array[]::text[], 'anon has no right on accounts');
select table_privs_are('private', 'accounts', 'authenticated', array[]::text[], 'authenticated has no right on accounts');
select table_privs_are('private', 'pseudonym_claims', 'anon', array[]::text[], 'anon has no right on claims');
select table_privs_are('private', 'pseudonym_claims', 'authenticated', array[]::text[], 'authenticated has no right on claims');
select is_empty(
  $$select table_name, column_name, grantee, privilege_type from information_schema.column_privileges
    where (table_schema, table_name) in (('public', 'profiles'), ('private', 'accounts'), ('private', 'pseudonym_claims'))
      and grantee in ('anon', 'authenticated', 'PUBLIC')
      and not (table_name = 'profiles' and grantee = 'authenticated' and privilege_type = 'SELECT')$$,
  'no single column grants more than the tables do'
);

-- The functions. A new function with the default rights can be called by everyone and fails here.

select set_eq(
  $$select p.pronamespace::regnamespace || '.' || p.proname from pg_proc p
    where p.pronamespace in ('public'::regnamespace, 'private'::regnamespace)
      and has_function_privilege('anon', p.oid, 'execute')$$,
  array['public.game_link_rankings', 'public.game_links', 'public.link_counts'],
  'anon can call exactly the public tutorial and ranking read functions'
);
select set_eq(
  $$select (p.pronamespace::regnamespace || '.' || p.proname) collate "default" from pg_proc p
    where p.pronamespace in ('public'::regnamespace, 'private'::regnamespace)
      and has_function_privilege('authenticated', p.oid, 'execute')$$,
  array['public.add_link', 'public.admin_hidden_game', 'public.admin_hidden_game_links', 'public.admin_hidden_games', 'public.admin_set_game_hidden',
    'public.admin_open_link_reports', 'public.admin_pending_game_proposals', 'public.admin_review_game_proposal', 'public.admin_list_accounts', 'public.admin_reinstate', 'public.admin_remove_invite',
    'public.admin_remove_link', 'public.admin_resolve_link_report', 'public.admin_restore_link', 'public.admin_suspend', 'public.change_pseudonym', 'public.delete_link',
    'public.game_link_rankings', 'public.game_links', 'public.game_proposal_lookup',
    'public.join_portal', 'public.link_counts', 'public.link_tags', 'public.my_account', 'public.my_game_proposals', 'public.my_links',
    'public.report_link', 'public.set_link_vote', 'public.update_link'],
  'authenticated can call exactly the allowed public functions'
);

-- The members used below

update public.profiles set pseudonym = 'zz-ben' where id = '00000000-0000-0000-0000-0000000000a2';
update public.profiles set pseudonym = 'zz-cleo' where id = '00000000-0000-0000-0000-0000000000a3';
update public.profiles set pseudonym = 'zz-dora' where id = '00000000-0000-0000-0000-0000000000a4';
insert into private.accounts (user_id, role, joined_at)
values
  ('00000000-0000-0000-0000-0000000000a2', 'member', now()),
  ('00000000-0000-0000-0000-0000000000a3', 'member', now()),
  ('00000000-0000-0000-0000-0000000000a4', 'admin', now());

-- A visitor

set local role anon;
select throws_ok($$select * from public.profiles$$, '42501', null, 'anon cannot read profiles');
select throws_ok($$select * from public.my_account()$$, '42501', null, 'anon cannot ask for an account');

-- A person who is joining

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';

select results_eq(
  $$select id::text from public.profiles$$,
  array['00000000-0000-0000-0000-0000000000a1'],
  'a signed-in person reads only their own profile'
);
select throws_ok(
  $$insert into public.profiles (id) values ('00000000-0000-0000-0000-0000000000a9')$$,
  '42501', null, 'a signed-in person cannot insert a profile'
);
select throws_ok(
  $$update public.profiles set pseudonym = 'zz-direct'$$,
  '42501', null, 'a signed-in person cannot update a profile'
);
select throws_ok(
  $$delete from public.profiles$$,
  '42501', null, 'a signed-in person cannot delete a profile'
);
select throws_ok(
  $$select public.set_admin('00000000-0000-0000-0000-0000000000a1')$$,
  '42501', null, 'a signed-in person cannot make themselves admin'
);
select throws_ok(
  $$select public.account_role('zz-a4@example.com')$$,
  '42501', null, 'a signed-in person cannot ask for the role of an address'
);
select throws_ok(
  $$insert into private.accounts (user_id, role) values ('00000000-0000-0000-0000-0000000000a1', 'admin')$$,
  '42501', null, 'a signed-in person cannot write their role'
);
select results_eq(
  $$select joined, pseudonym, is_admin from public.my_account()$$,
  $$values (false, null::text, false)$$,
  'my_account says a joining person has not joined'
);
select throws_ok(
  $$select public.change_pseudonym('zz-early')$$,
  '42501', null, 'someone who has not joined cannot change a pseudonym'
);
select throws_ok(
  $$select public.join_portal('zz-anna', null)$$,
  '23514', 'guidelines_not_accepted', 'joining without a guidelines version is refused'
);
select throws_ok(
  $$select public.join_portal('zz-anna', 2)$$,
  '23514', 'guidelines_not_accepted', 'joining with the earlier guidelines version is refused'
);
select throws_ok(
  $$select public.join_portal('zz-anna', 4)$$,
  '23514', 'guidelines_not_accepted', 'joining with a later guidelines version is refused'
);

reset role;
select ok(not private.is_member(), 'a joining person is not a member');
select results_eq(
  $$select p.pseudonym is null,
      not exists (select 1 from private.accounts a where a.user_id = p.id),
      not exists (select 1 from private.pseudonym_claims c where c.user_id = p.id)
    from public.profiles p where p.id = '00000000-0000-0000-0000-0000000000a1'$$,
  $$values (true, true, true)$$,
  'a refused join stores nothing'
);

set local role authenticated;
select lives_ok($$select public.join_portal('zz-anna', 3)$$, 'joining with version 3 works');
select results_eq(
  $$select joined, pseudonym, is_admin from public.my_account()$$,
  $$values (true, 'zz-anna', false)$$,
  'my_account then says the person has joined'
);

reset role;
select results_eq(
  $$select joined_at is not null, guidelines_version, guidelines_accepted_at is not null, role
    from private.accounts where user_id = '00000000-0000-0000-0000-0000000000a1'$$,
  $$values (true, 3, true, 'member')$$,
  'joining stores the time, the accepted version and when it was accepted'
);
-- now() stands still inside a transaction, so old times show whether a second call writes. Version 1 is
-- what a person holds who joined before the guidelines changed: they are not asked again.
update private.accounts set joined_at = '2000-01-01', guidelines_accepted_at = '2000-01-01', guidelines_version = 1
  where user_id = '00000000-0000-0000-0000-0000000000a1';

set local role authenticated;
select lives_ok(
  $$select public.join_portal('zz-again', 3)$$,
  'a person who accepted version 1 can call it with 3 without an error'
);

reset role;
select results_eq(
  $$select p.pseudonym, a.joined_at = '2000-01-01', a.guidelines_accepted_at = '2000-01-01', a.guidelines_version,
      not exists (select 1 from private.pseudonym_claims c where c.key = private.pseudonym_key('zz-again'))
    from public.profiles p join private.accounts a on a.user_id = p.id
    where p.id = '00000000-0000-0000-0000-0000000000a1'$$,
  $$values ('zz-anna', true, true, 1, true)$$,
  'a second join changes nothing, and the stored version stays 1'
);

-- A member

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}';
select lives_ok($$select public.change_pseudonym('zz-benno')$$, 'a member can change their pseudonym');
select results_eq(
  $$select pseudonym from public.profiles$$,
  array['zz-benno'],
  'the new pseudonym is stored'
);
reset role;
select ok(private.is_member(), 'a joined person is a member');

-- A suspended member

update private.accounts set suspended_at = now(), suspension_reason = 'zz test reason'
  where user_id = '00000000-0000-0000-0000-0000000000a3';
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}';
select ok(not private.is_member(), 'a suspended person is not a member');

set local role authenticated;
select throws_ok(
  $$select public.change_pseudonym('zz-clio')$$,
  '42501', null, 'a suspended person cannot change their pseudonym'
);
select throws_ok(
  $$update public.profiles set pseudonym = 'zz-clio'$$,
  '42501', null, 'a suspended person cannot write their pseudonym directly'
);
select lives_ok($$select public.join_portal('zz-clio', 3)$$, 'a suspended person can call join_portal');
select results_eq(
  $$select joined, pseudonym, is_admin, suspension_reason from public.my_account()$$,
  $$values (true, 'zz-cleo', false, 'zz test reason')$$,
  'join_portal changes nothing for them, and my_account gives the reason'
);

-- The admin role, given with the secret key only

reset role;
set local role service_role;
select results_eq(
  $$select public.account_role(email)
    from unnest(array['zz-a5@example.com', 'ZZ-A2@example.com', 'zz-a4@example.com', 'zz-none@example.com'])
      with ordinality t(email, n) order by n$$,
  $$values ('member'), ('member'), ('admin'), (null)$$,
  'account_role gives the role of an address, and nothing without an account'
);
reset role;
select is_empty(
  $$select 1 from private.accounts where user_id = '00000000-0000-0000-0000-0000000000a5'$$,
  'asking for a role stores nothing'
);
set local role service_role;
select results_eq(
  $$select public.set_admin('00000000-0000-0000-0000-0000000000a3')$$,
  array[true],
  'set_admin answers true for a joined account'
);
select results_eq(
  $$select public.set_admin('00000000-0000-0000-0000-0000000000a5')$$,
  array[false],
  'set_admin answers false for an account that has not joined'
);

select results_eq(
  $$select public.account_role('zz-a5@example.com')$$,
  array['admin'],
  'account_role knows an admin who has not joined'
);

reset role;
select results_eq(
  $$select role, suspended_at is not null, suspension_reason
    from private.accounts where user_id = '00000000-0000-0000-0000-0000000000a3'$$,
  $$values ('admin', true, 'zz test reason')$$,
  'set_admin leaves a suspension in place'
);

set local role authenticated;
select results_eq(
  $$select is_admin from public.my_account()$$,
  array[false],
  'a suspended admin is not an admin'
);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a5","role":"authenticated"}';
select results_eq(
  $$select joined, is_admin from public.my_account()$$,
  $$values (false, false)$$,
  'an admin who has not joined is not an admin yet'
);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}';
select results_eq(
  $$select joined, is_admin from public.my_account()$$,
  $$values (true, true)$$,
  'a joined, active admin is an admin'
);

select * from finish();
rollback;
