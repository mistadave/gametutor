// Sign in, reopen Chrome with the same profile, then sign out against the local stack.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

import { openBrowser } from '../../scripts/browser.mjs';
import { serveBuild } from '../../scripts/serve-build.mjs';
import { cleanUp, joinedMember } from '../integration/helpers.mjs';

const profile = mkdtempSync(join(tmpdir(), 'gametutor-session-'));
const catalogue = '/games?genre=rpg';
let server;
let browser;

after(async () => {
  try {
    await browser?.close();
  } finally {
    server?.close();
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    cleanUp();
  }
});

test('a member returns to the catalogue, stays signed in after a browser restart, and signs out', async () => {
  const { email, password, pseudonym } = await joinedMember();
  server = await serveBuild();
  browser = await openBrowser(server.base, profile);
  await browser.open(catalogue);
  await browser.waitForText('Search games');
  assert.ok(await browser.js(`!performance.getEntriesByType('resource').some(
    (request) => new URL(request.name).pathname.endsWith('/rpc/my_account')
  )`), 'the visitor made an account request');

  await browser.click('Sign in');
  await browser.type('Email', email);
  await browser.type('Password', password);
  await browser.js("document.querySelector('main button[type=submit]').click()");
  await browser.waitForText('Search games');
  assert.ok(await browser.js(`location.pathname + location.search === ${JSON.stringify(catalogue)}`));
  assert.ok(await browser.js(`document.querySelector('header [href="/account"]')?.textContent.trim() === ${JSON.stringify(pseudonym)}`));

  await browser.close();
  browser = await openBrowser(server.base, profile);
  await browser.open(catalogue);
  await browser.waitForText(pseudonym);
  await browser.click('Sign out');
  await browser.waitForText('Sign in');
  assert.ok(await browser.js(`location.pathname + location.search === ${JSON.stringify(catalogue)}`));
  assert.ok(await browser.js(`localStorage.getItem('gametutor-auth') === null`), 'the session remains stored');
});
