-- Which pseudonyms the database accepts, and which two count as the same.
-- Everything, fixtures included, is rolled back at the end.
begin;
create extension if not exists pgtap with schema extensions;
select plan(40);

-- Names that real accounts hold here must not decide these tests. The rollback brings them back.
delete from private.pseudonym_claims;

-- b1 is a member, b2 is still joining.
insert into auth.users (instance_id, id, aud, role, email)
select '00000000-0000-0000-0000-000000000000', ('00000000-0000-0000-0000-0000000000' || n)::uuid,
  'authenticated', 'authenticated', 'zz-' || n || '@example.com'
from unnest(array['b1', 'b2']) n;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}';
select lives_ok($$select public.join_portal('Uno', 1)$$, 'a member joins');

-- Accepted

select lives_ok(format('select public.change_pseudonym(%L)', name), 'accepted: ' || what)
from (values
  ('xyz', '3 characters'),
  (repeat('k', 24), '24 characters'),
  ('Zoë', 'Zoë'),
  ('Müller', 'Müller'),
  ('Bœuf', 'Bœuf'),
  ('a_b-c', '_ and - inside')
) t(name, what);

select lives_ok($$select public.change_pseudonym(U&'Ju\0308rg')$$, 'accepted: a decomposed ü');
select results_eq(
  $$select pseudonym from public.profiles$$,
  $$values (U&'J\00FCrg')$$,
  'it is stored composed'
);
select lives_ok($$select public.change_pseudonym('  Vera  ')$$, 'accepted: spaces around the name');
select results_eq($$select pseudonym from public.profiles$$, array['Vera'], 'they are removed');

-- Refused for their form

select throws_ok(format('select public.change_pseudonym(%L)', name), '23514', null, 'refused: ' || what)
from (values
  ('qw', '2 characters'),
  (repeat('m', 25), '25 characters'),
  ('', 'empty'),
  ('   ', 'only spaces'),
  ('qw er', 'a space inside'),
  ('_qwer', 'a leading _'),
  ('-qwer', 'a leading -'),
  (U&'Ann\0430', 'a Cyrillic а'),
  (U&'qwer\+01F600', 'an emoji'),
  ('<b>x</b>', 'markup')
) t(name, what);

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}';
select throws_ok($$select public.join_portal('qw', 1)$$, '23514', null, 'joining keeps the same form rules');

-- Look-alikes of a name that is taken

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}';
select lives_ok($$select public.change_pseudonym('Zoe-Lowe')$$, 'the member takes Zoe-Lowe');
select lives_ok($$select public.change_pseudonym('Straße')$$, 'the member takes Straße');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}';
select throws_ok(format('select public.join_portal(%L, 1)', name), '23505', null, 'taken: ' || name)
from unnest(array['zoelowe', 'Z0eL0we', 'ZOË_LOWE', 'zoeIowe', 'zoe1owe', 'Strasse']) name;

-- Reserved for nobody

select throws_ok(format('select public.join_portal(%L, 1)', name), '23505', null, 'reserved: ' || name)
from unnest(array['admin', 'Adm1n', 'Administrator', 'moderator', 'Game-Tutor']) name;

select results_eq(
  $$select joined, pseudonym from public.my_account()$$,
  $$values (false, null::text)$$,
  'none of the refused names was stored'
);

-- A name once used stays with its owner

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}';
select lives_ok($$select public.change_pseudonym('Umberto')$$, 'the member gives up Zoe-Lowe and Straße');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}';
select throws_ok($$select public.join_portal('Zoe-Lowe', 1)$$, '23505', null, 'another person cannot take the old name');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}';
select lives_ok($$select public.change_pseudonym('Zoe-Lowe')$$, 'its owner can take it back');

reset role;
delete from auth.users where id = '00000000-0000-0000-0000-0000000000b1';
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}';
select throws_ok(
  $$select public.join_portal('Zoe-Lowe', 1)$$,
  '23505', null, 'the name stays taken after its account is deleted'
);

select * from finish();
rollback;
