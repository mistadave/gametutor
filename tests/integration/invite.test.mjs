// Local integration tests for the admin link function. Assertions never print links or tokens.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { after, before, test } from 'node:test';

import { stackEnv } from '../../scripts/stack.mjs';
import { cleanUp, client, joinedMember, newPerson, sql } from './helpers.mjs';

const { url, databaseContainer } = stackEnv();
const started = new Date().toISOString();
const sensitiveValues = new Set();
let admin;

before(async () => {
  admin = await joinedMember({ admin: true });
  sensitiveValues.add(admin.email);
});

after(() => {
  try {
    const runtime = databaseContainer.replace('supabase_db_', 'supabase_edge_runtime_');
    const output = spawnSync('docker', ['logs', '--since', started, runtime], { encoding: 'utf8' });
    assert.equal(output.status, 0, 'could not read local Edge Runtime logs');
    const logs = `${output.stdout}${output.stderr}`;
    assert.ok([...sensitiveValues].every((value) => !logs.includes(value)),
      'an invitation token or email address reached the Edge Runtime logs');
  } finally {
    cleanUp();
  }
});

async function invoke(caller, body, options = {}) {
  if (typeof body?.email === 'string') sensitiveValues.add(body.email.trim().toLowerCase());
  const { data, error, response } = await caller.functions.invoke('invite-member', { body, ...options });
  const http = response ?? error?.context;
  const failure = error && typeof http?.json === 'function' ? await http.json().catch(() => null) : null;
  if (typeof data?.tokenHash === 'string') sensitiveValues.add(data.tokenHash);
  return { data, status: http?.status, code: failure?.code };
}

async function issue(request) {
  const answer = await invoke(admin.client, request);
  assert.equal(answer.status, 200, 'the admin did not receive a link');
  assert.ok(typeof answer.data?.tokenHash === 'string' && answer.data.tokenHash.length > 0, 'the link has no token');
  assert.ok(typeof answer.data.userId === 'string' && answer.data.userId.length > 0, 'the link has no account');
  return answer.data;
}

const invite = (email) => issue({ action: 'invite', email });
const recover = (userId) => issue({ action: 'recovery', userId });
const accountCount = (email) => sql(`select count(*) from auth.users where email = '${email}'`);

async function open(link) {
  const visitor = client();
  const { data, error } = await visitor.auth.verifyOtp({ token_hash: link.tokenHash, type: link.type });
  return { visitor, signedIn: Boolean(data.session), code: error?.code };
}

async function finish(visitor, { password, pseudonym }) {
  assert.ok(!(await visitor.auth.updateUser({ password })).error, 'the invitee could not set their password');
  const { error } = await visitor.rpc('join_portal', { p_pseudonym: pseudonym, p_guidelines_version: 1 });
  assert.ok(!error, 'the invitee could not finish joining');
  const { data } = await visitor.rpc('my_account');
  assert.equal(data?.[0]?.joined, true);
}

async function exactlyOneWorks(links) {
  const answers = [];
  for (const link of links) answers.push(await open(link));
  assert.equal(answers.filter((result) => result.signedIn).length, 1, 'exactly one link should work');
  assert.ok(answers.every((result) => result.signedIn || result.code === 'otp_expired'),
    'every replaced link should fail as expired');
}

test('answers an unauthenticated CORS preflight', async () => {
  const response = await fetch(new URL('/functions/v1/invite-member', url), {
    method: 'OPTIONS',
    headers: {
      Origin: 'http://localhost:8080',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'authorization, apikey, content-type',
    },
  });
  assert.ok(response.ok, 'the preflight failed');
  assert.equal(response.headers.get('access-control-allow-origin'), '*');
  assert.ok(response.headers.get('access-control-allow-methods')?.includes('POST')
    || response.headers.get('access-control-allow-methods') === '*', 'POST is absent from allowed methods');
});

test('validates the method and request fields for an admin', async () => {
  const invalid = await invoke(admin.client, { action: 'invite', email: 'invalid address' });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.code, 'invalid_request');
  const method = await invoke(admin.client, undefined, { method: 'GET' });
  assert.equal(method.status, 405);
  assert.equal(method.code, 'method_not_allowed');
  const absent = await invoke(admin.client, { action: 'recovery', userId: '00000000-0000-4000-8000-00000000000a' });
  assert.equal(absent.status, 404);
  assert.equal(absent.code, 'no_such_account');
  const joined = await invoke(admin.client, { action: 'invite', email: admin.email });
  assert.equal(joined.status, 409);
  assert.equal(joined.code, 'already_member');
});

test('refuses missing and invalid credentials and denies a signed-in member', async () => {
  const { email } = newPerson();
  const request = { action: 'invite', email };
  const visitor = await invoke(client(), request);
  assert.equal(visitor.status, 401);
  assert.ok(!visitor.data, 'a visitor received link data');
  const invalid = await invoke(client(), request, { headers: { Authorization: 'Bearer invalid-test-bearer' } });
  assert.equal(invalid.status, 401);
  assert.ok(!invalid.data, 'an invalid bearer received link data');
  const member = await joinedMember();
  sensitiveValues.add(member.email);
  const denied = await invoke(member.client, request);
  assert.equal(denied.status, 403);
  assert.equal(denied.code, 'not_admin');
  assert.ok(!denied.data, 'a member received link data');
  assert.equal(accountCount(email), '0');
});

test('renewing an unclicked invite keeps one account, and the new link completes joining', async () => {
  const person = newPerson();
  const first = await invite(person.email);
  assert.equal(first.earlier, false);
  assert.equal(first.joined, false);
  assert.equal(first.type, 'invite');

  const latest = await invite(` ${person.email.toUpperCase()} `);
  assert.equal(latest.earlier, true);
  assert.equal(latest.joined, false);
  assert.equal(latest.type, 'invite');
  assert.ok(first.userId === latest.userId, 'the renewal created another account');
  assert.equal(accountCount(person.email), '1');
  assert.equal((await open(first)).code, 'otp_expired');

  const { visitor, signedIn } = await open(latest);
  assert.ok(signedIn, 'the replacement invite cannot be opened');
  await finish(visitor, person);
  assert.ok(!(await client().auth.signInWithPassword({ email: person.email, password: person.password })).error,
    'the new member cannot sign in with their password');
});

test('a clicked invite can be renewed for unfinished joining', async () => {
  const person = newPerson();
  const first = await invite(person.email);
  assert.ok((await open(first)).signedIn, 'the invite cannot be opened');

  const renewed = await invite(person.email);
  assert.ok(first.userId === renewed.userId, 'the unfinished account changed');
  assert.equal(renewed.earlier, true);
  assert.equal(renewed.joined, false);
  assert.equal(renewed.type, 'recovery');
  const { visitor, signedIn } = await open(renewed);
  assert.ok(signedIn, 'the recovery link for an unfinished account cannot be opened');
  await finish(visitor, person);
});

test('three simultaneous invitations create one account and one usable link', async () => {
  const { email } = newPerson();
  const links = await Promise.all([invite(email), invite(email), invite(email)]);
  assert.equal(new Set(links.map(({ userId }) => userId)).size, 1);
  assert.equal(accountCount(email), '1');
  await exactlyOneWorks(links);
});

test('only the newest recovery link for a joined member can be used', async () => {
  const member = await joinedMember();
  sensitiveValues.add(member.email);
  const old = await recover(member.userId);
  const latest = await recover(member.userId);
  assert.equal(latest.joined, true);
  assert.equal(latest.earlier, true);
  assert.equal(latest.type, 'recovery');
  assert.equal((await open(old)).code, 'otp_expired');
  assert.ok((await open(latest)).signedIn, 'the newest recovery link cannot be opened');
});

test('two simultaneous requests for recovery produce exactly one usable link', async () => {
  const member = await joinedMember();
  sensitiveValues.add(member.email);
  const links = await Promise.all([recover(member.userId), recover(member.userId)]);
  await exactlyOneWorks(links);
});

test('removing an invite invalidates its link and the address can be invited again', async () => {
  const { email } = newPerson();
  const link = await invite(email);
  const { error } = await admin.client.rpc('admin_remove_invite', { p_user: link.userId });
  assert.ok(!error, 'a pending invite could not be removed');
  assert.equal((await open(link)).code, 'otp_expired');
  assert.equal(accountCount(email), '0');
  const next = await invite(email);
  assert.equal(next.earlier, false);
  assert.ok(next.userId !== link.userId, 'the removed account was reused');
  assert.ok((await open(next)).signedIn, 'the new invite cannot be opened');
});

test('joining and removing the same invite never delete a joined account', async () => {
  for (let round = 0; round < 10; round++) {
    const person = newPerson();
    const link = await invite(person.email);
    const { visitor, signedIn } = await open(link);
    assert.ok(signedIn, 'the pending member could not open their invite');
    const [joining, removing] = await Promise.all([
      visitor.rpc('join_portal', { p_pseudonym: person.pseudonym, p_guidelines_version: 1 }),
      admin.client.rpc('admin_remove_invite', { p_user: link.userId }),
    ]);
    if (joining.error) {
      assert.equal(joining.error.code, 'P0001');
      assert.equal(joining.error.message, 'account_removed');
      assert.ok(!removing.error, 'removal failed after it won the race');
      assert.equal(accountCount(person.email), '0');
    } else {
      assert.equal(removing.error?.code, '23514');
      assert.equal(removing.error?.message, 'already_joined');
      const { data } = await visitor.rpc('my_account');
      assert.equal(data?.[0]?.joined, true);
      assert.equal(accountCount(person.email), '1');
    }
  }
});
