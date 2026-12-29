// What `npm run admin` does with an address, against the running local stack.
//
//   node --test tests/integration/admin.test.mjs
//
// The output of the command holds a link: no check here may print it.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { after, test } from 'node:test';

import { cleanUp, createInvite, joinedMember, newPerson, sql } from './helpers.mjs';

after(cleanUp);

/** Runs the real command. `link` names the page and kind of the printed link, if there is one. */
function admin(...args) {
  const run = spawnSync('npm', ['run', '--silent', 'admin', '--', ...args], { encoding: 'utf8' });
  const printed = /:8080\/([\w-]+)#token_hash=\w+&type=(\w+)/.exec(run.stdout);
  return { status: run.status, output: run.stdout + run.stderr, link: printed && `${printed[1]} ${printed[2]}` };
}

/** The role of an account and whether its links are still the same. */
const account = (email) =>
  sql(`select coalesce(a.role, 'member'), md5(concat(u.confirmation_token, u.recovery_token, u.confirmation_sent_at,
         u.recovery_sent_at))
       from auth.users u left join private.accounts a on a.user_id = u.id where u.email = '${email}'`);
const role = (email) => account(email).split('|')[0];

/** The command stops with one line that names the way out, and nothing has changed. */
function refuses(email, typed = email) {
  const before = account(email);
  const run = admin(typed);

  assert.equal(run.status, 1);
  assert.ok(run.link === null, 'a link was printed');
  assert.ok(run.output.trim().split('\n').length === 1, 'the message has more than one line');
  assert.ok(run.output.startsWith('FAIL: ') && run.output.includes('--promote'), 'the message does not say what to do');
  assert.equal(account(email), before);
}

test('a member stays a member, unless --promote is given', async () => {
  const { email } = await joinedMember();

  refuses(email);
  refuses(email, email.toUpperCase());

  const run = admin(email, '--promote');
  assert.equal(run.status, 0);
  assert.equal(run.link, 'new-password recovery');
  assert.equal(role(email), 'admin');
});

test('an open invite stays one of a member, unless --promote is given', async () => {
  const { email } = newPerson();
  await createInvite(email);

  refuses(email);

  const run = admin(email, '--promote');
  assert.equal(run.status, 0);
  assert.equal(run.link, 'join invite');
  assert.equal(role(email), 'admin');
});

test('the admin gets a new link, before joining and after', async () => {
  const unfinished = newPerson();
  for (const attempt of ['first', 'second']) {
    const run = admin(unfinished.email);
    assert.equal(run.status, 0, attempt);
    assert.equal(run.link, 'join invite', attempt);
    assert.equal(role(unfinished.email), 'admin', attempt);
  }

  const { email } = await joinedMember({ admin: true });
  const run = admin(email);
  assert.equal(run.status, 0);
  assert.equal(run.link, 'new-password recovery');
});
