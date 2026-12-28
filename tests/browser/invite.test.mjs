// The admin creates an invite and copies the link, against the local stack.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';

import { openBrowser } from '../../scripts/browser.mjs';
import { serveBuild } from '../../scripts/serve-build.mjs';
import { cleanUp, joinedMember, newPerson } from '../integration/helpers.mjs';

let server;
let browser;

after(async () => {
  try {
    await browser?.close();
  } finally {
    server?.close();
    cleanUp();
  }
});

/** The field with this label, as an expression in the page. */
const field = (label) =>
  `[...document.querySelectorAll('label')].find((l) => l.innerText.trim() === ${JSON.stringify(label)}).control`;

test('the admin invites a new address and copies the link', async () => {
  const admin = await joinedMember({ admin: true });
  const friend = newPerson();
  server = await serveBuild();
  browser = await openBrowser(server.base);
  await browser.open('/sign-in');
  await browser.type('Email', admin.email);
  await browser.type('Password', admin.password);
  await browser.js("document.querySelector('main button[type=submit]').click()");
  await browser.waitForText('Search games');

  await browser.click('Members');
  await browser.type('Email', friend.email);
  await browser.click('Create invite link');
  await browser.click('Copy link');
  await browser.waitForText('Link copied.');

  // Never assert.equal on the link: a failure would print it.
  assert.ok(await browser.js(`(() => {
    const link = new URL(${field('Link')}.value);
    return link.origin === location.origin && link.pathname === '/join' && link.hash.startsWith('#token_hash=');
  })()`), 'the field "Link" holds no join link of this portal');
  assert.ok(await browser.js(`${field('Email')}.value === ''`), 'the email field was not emptied');
});
