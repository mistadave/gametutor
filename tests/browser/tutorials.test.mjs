// Links on the page of a game, against the local stack: a member adds them, a visitor reads them.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, before, test } from 'node:test';

import { openBrowser } from '../../scripts/browser.mjs';
import { serveBuild } from '../../scripts/serve-build.mjs';
import { cleanUp, joinedMember } from '../integration/helpers.mjs';

let server;
let browser;

before(async () => {
  server = await serveBuild();
  browser = await openBrowser(server.base);
});

after(async () => {
  try {
    await browser?.close();
  } finally {
    server?.close();
    cleanUp();
  }
});

test('a visitor reads the links of a member, the newest first', async () => {
  const member = await joinedMember();
  const hex = randomBytes(6).toString('hex');
  const first = { url: `https://example.com/${hex}/first`, title: `First ${hex}` };
  const second = { url: `https://example.com/${hex}/second`, title: `Second ${hex}` };
  for (const link of [first, second]) {
    const { error } = await member.client.rpc('add_link', {
      p_slug: 'elden-ring',
      p_url: link.url,
      p_title: link.title,
      p_type: 'article',
      p_language: 'en',
    });
    assert.equal(error, null);
  }

  await browser.open('/games/elden-ring');
  await browser.waitForText(second.title);

  const section = await browser.js(`document.querySelector('app-tutorials-section').innerText`);
  assert.ok(section.includes(first.title), 'the first link is not listed');
  assert.ok(section.includes(second.title), 'the second link is not listed');
  assert.ok(section.indexOf(second.title) < section.indexOf(first.title), 'the newest link is not first');
  assert.ok(section.includes(member.pseudonym), 'the pseudonym of the member is not shown');
});

test('a member adds a link in the dialog, and a visitor sees it', async () => {
  const { email, password, pseudonym } = await joinedMember();
  const hex = randomBytes(6).toString('hex');
  const url = `https://example.com/${hex}/dialog`;
  const title = `Dialog ${hex}`;
  const choose = (label, value) =>
    browser.js(`(() => {
      const select = [...document.querySelectorAll('dialog[open] label')]
        .find((element) => element.innerText.trim() === ${JSON.stringify(label)}).control;
      select.value = ${JSON.stringify(value)};
      select.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);

  await browser.open('/games/elden-ring');
  await browser.click('Sign in');
  await browser.type('Email', email);
  await browser.type('Password', password);
  await browser.js("document.querySelector('main button[type=submit]').click()");
  // Only text on the page counts, so this is the button and not the one in the closed dialog.
  await browser.waitForText('Add link');
  await browser.click('Add link');
  await browser.waitForText('Add a link for Elden Ring');
  await browser.type('Address', url);
  await browser.type('Title', title);
  await choose('Type', 'article');
  await choose('Language', 'en');
  await browser.js("document.querySelector('dialog[open] button[type=submit]').click()");
  await browser.waitForText(title);
  await browser.waitForText('Link added.');

  assert.ok(await browser.js(`document.querySelector('dialog[open]') === null`), 'the dialog is still open');
  assert.ok(
    await browser.js(`document.activeElement.innerText.startsWith(${JSON.stringify(title)})`),
    'the new title does not have the focus',
  );

  await browser.click('Sign out');
  await browser.waitForText('Sign in');
  await browser.open('/games/elden-ring');
  await browser.waitForText(title);
  const section = await browser.js(`document.querySelector('app-tutorials-section').innerText`);
  assert.ok(section.includes(pseudonym), 'the pseudonym of the member is not shown');
  assert.ok(await browser.js(`localStorage.getItem('gametutor-auth') === null`), 'the visitor is still signed in');
});
