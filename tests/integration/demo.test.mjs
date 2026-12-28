// The accounts of "npm run demo", under random names: your own demo accounts stay as they are.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, test } from 'node:test';

import { createDemo } from '../../scripts/demo.mjs';
import { client, sql } from './helpers.mjs';

const prefix = `t${randomBytes(5).toString('hex')}`;

after(() => {
  sql(`delete from private.pseudonym_claims where user_id in (select id from auth.users where email like '${prefix}-%');
       delete from auth.users where email like '${prefix}-%';`);
});

async function account(email, password) {
  const person = client();
  const { error } = await person.auth.signInWithPassword({ email, password });
  assert.ok(!error, 'a demo account cannot sign in');
  const { data } = await person.rpc('my_account');
  return data[0];
}

async function openInvite(link) {
  const { hash, pathname } = new URL(link);
  assert.equal(pathname, '/join');
  const values = new URLSearchParams(hash.slice(1));
  const person = client();
  const { error } = await person.auth.verifyOtp({ token_hash: values.get('token_hash'), type: values.get('type') });
  assert.ok(!error, 'the invite cannot be opened');
  return person;
}

async function checkAccounts({ password, admin, member, suspended }) {
  assert.equal((await account(admin, password)).is_admin, true);
  const plain = await account(member, password);
  assert.deepEqual([plain.joined, plain.is_admin, plain.suspension_reason], [true, false, null]);
  assert.equal((await account(suspended, password)).suspension_reason, 'Example of a suspension.');
}

test('makes an admin, a member, a suspended member and an open invite', async () => {
  const demo = await createDemo(prefix);
  await checkAccounts(demo);
  await openInvite(demo.invite);
});

test('a second run keeps the accounts, sets a new password and renews the opened invite', async () => {
  const before = sql(`select count(*) from auth.users where email like '${prefix}-%'`);
  sql(`update private.accounts set suspended_at = now(), suspension_reason = 'x'
       where user_id = (select id from auth.users where email = '${prefix}-member@example.com')`);
  const demo = await createDemo(prefix);
  assert.equal(sql(`select count(*) from auth.users where email like '${prefix}-%'`), before);
  await checkAccounts(demo);

  const invited = await openInvite(demo.invite);
  const { error } = await invited.rpc('join_portal', { p_pseudonym: `${prefix}-invited`, p_guidelines_version: 1 });
  assert.ok(!error, 'the invited person cannot join');
  assert.equal((await createDemo(prefix)).invite, null);
});
