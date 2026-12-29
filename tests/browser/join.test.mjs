// Joining through an invite link, in a real browser against the running local stack.
//
//   npm run build && node --test tests/browser/join.test.mjs
//
// No check here may print the link: a failed assertion shows its values.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { after, test } from 'node:test';

import { openBrowser } from '../../scripts/browser.mjs';
import { serveBuild } from '../../scripts/serve-build.mjs';
import { cleanUp, client, newPerson, sql } from '../integration/helpers.mjs';

let server;
let browser;

after(async () => {
  await browser?.close();
  server?.close();
  cleanUp();
});

test('the link of the admin command makes a new person a member', async () => {
  const { email, pseudonym, password } = newPerson();
  const output = execFileSync('npm', ['run', '--silent', 'admin', '--', email], { encoding: 'utf8' });
  const printed = /http:\/\/localhost:8080\S+/.exec(output)?.[0];
  assert.ok(printed, 'the command printed no link');
  const link = new URL(printed);
  const unused = () => sql(`select email_confirmed_at is null from auth.users where email = '${email}'`);

  server = await serveBuild();
  browser = await openBrowser(server.base);
  await browser.open(link.pathname + link.hash);
  await browser.waitForText('Accept invitation');
  assert.equal(unused(), 't', 'opening the link already used it');

  await browser.click('Accept invitation');
  await browser.waitForText('Create your account');
  assert.ok(await browser.js(`[...document.querySelectorAll('input')].some((i) => i.value === '${email}')`));

  assert.equal(unused(), 'f');
  assert.ok(await browser.js(`!location.href.includes('token_hash')`), 'the address still holds the token');
  const role = sql(`select a.role from private.accounts a join auth.users u on u.id = a.user_id
                    where u.email = '${email}'`);
  assert.equal(role, 'admin');

  await browser.type('Pseudonym', pseudonym);
  await browser.type('Password', password);
  await browser.click('I accept the user guidelines');
  await browser.click('Join Gametutor');
  await browser.waitForText('Search games');
  assert.ok(await browser.js(`location.pathname === '/games' && !location.hash`), 'not on the catalogue');

  const { error } = await client().auth.signInWithPassword({ email, password });
  assert.ok(!error, 'signing in with the new password failed');
});
