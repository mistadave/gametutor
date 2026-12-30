// A report on the page of a game reaches the admin queue, each person in a browser of their own.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, before, test } from 'node:test';

import { openBrowser } from '../../scripts/browser.mjs';
import { serveBuild } from '../../scripts/serve-build.mjs';
import { cleanUp, joinedMember } from '../integration/helpers.mjs';

let server;
let memberBrowser;
let adminBrowser;

before(async () => {
  server = await serveBuild();
  memberBrowser = await openBrowser(server.base);
  adminBrowser = await openBrowser(server.base);
});

after(async () => {
  try {
    await memberBrowser?.close();
    await adminBrowser?.close();
  } finally {
    server?.close();
    cleanUp();
  }
});

async function signIn(browser, { email, password }) {
  await browser.open('/sign-in');
  await browser.type('Email', email);
  await browser.type('Password', password);
  await browser.js("document.querySelector('main button[type=submit]').click()");
  await browser.waitForText('Search games');
}

test('the report of a member appears in the admin queue, and the tutorial stays public', async () => {
  const author = await joinedMember();
  const member = await joinedMember();
  const admin = await joinedMember({ admin: true });
  const hex = randomBytes(6).toString('hex');
  const title = `Reported ${hex}`;
  const note = `Shows another game ${hex}`;
  const { error } = await author.client.rpc('add_link', {
    p_slug: 'elden-ring', p_url: `https://example.com/${hex}/reported`,
    p_title: title, p_type: 'article', p_language: 'en',
  });
  assert.equal(error, null);
  const reportButton = `[...document.querySelectorAll('button[data-report]')]
    .find((button) => button.textContent.trim() === ${JSON.stringify(`Report link: ${title}`)})`;

  await signIn(memberBrowser, member);
  await memberBrowser.open('/games/elden-ring');
  await memberBrowser.waitForText(title);
  await memberBrowser.js(`(() => { const button = ${reportButton}; button.focus(); button.click(); })()`);
  await memberBrowser.waitForText('Note (optional)');
  assert.ok(await memberBrowser.js(`document.activeElement.matches('dialog[open] select')`), 'the reason has no focus');
  await memberBrowser.js(`(() => {
    const select = document.querySelector('dialog[open] select');
    select.value = 'wrong_game';
    select.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await memberBrowser.type('Note (optional)', note);
  await memberBrowser.js("document.querySelector('dialog[open] button[type=submit]').click()");
  await memberBrowser.waitForText('Report sent.');
  assert.ok(await memberBrowser.js(`document.activeElement === ${reportButton}`), 'the focus did not return');

  await memberBrowser.open('/admin/queue');
  await memberBrowser.waitForText("You can't open this page");
  assert.ok(!(await memberBrowser.js('document.body.innerText')).includes(note), 'a member reads the report');

  await memberBrowser.click('Sign out');
  await memberBrowser.waitForText('Sign in');
  await memberBrowser.open('/games/elden-ring');
  await memberBrowser.waitForText(title);
  assert.ok(await memberBrowser.js(`!${reportButton}`), 'a visitor can report');

  await signIn(adminBrowser, admin);
  await adminBrowser.open('/admin/queue');
  await adminBrowser.waitForText(note);
  const row = await adminBrowser.js(`[...document.querySelectorAll('app-open-reports li')]
    .find((item) => item.innerText.includes(${JSON.stringify(title)}))?.innerText`);
  for (const part of [title, 'Elden Ring', 'Wrong game', note]) {
    assert.ok(row?.includes(part), `"${part}" is not in the row of the report`);
  }
});
