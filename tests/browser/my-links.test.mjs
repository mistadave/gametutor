// The own links on "My links", against the local stack: a member corrects one and deletes it.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, before, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';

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

/** For what is not text on the page, such as the focus. */
async function waitFor(expression, what) {
  for (const end = Date.now() + 15_000; !(await browser.js(expression)); await sleep(100)) {
    assert.ok(Date.now() < end, `${what} did not happen`);
  }
}

/** The button of a row, found by its whole name, which also holds the hidden title. */
const rowButton = (name) =>
  `[...document.querySelectorAll('app-my-links-page li button')]
    .find((button) => button.textContent.trim() === ${JSON.stringify(name)})`;

test('a member corrects the title of an own link and deletes it', async () => {
  const member = await joinedMember();
  const hex = randomBytes(6).toString('hex');
  const title = `Tpyo ${hex}`;
  const corrected = `Typo ${hex}`;
  const { error } = await member.client.rpc('add_link', {
    p_slug: 'elden-ring',
    p_url: `https://example.com/${hex}/own`,
    p_title: title,
    p_type: 'article',
    p_language: 'en',
  });
  assert.equal(error, null);

  await browser.open('/sign-in');
  await browser.type('Email', member.email);
  await browser.type('Password', member.password);
  await browser.js("document.querySelector('main button[type=submit]').click()");
  await browser.waitForText('Search games');
  await browser.click('My links');
  await browser.waitForText(title);

  await waitFor(`!!${rowButton(`Edit link: ${title}`)}`, 'the button "Edit link"');
  await browser.js(`${rowButton(`Edit link: ${title}`)}.click()`);
  const field = `[...document.querySelectorAll('dialog[open] label')]
    .find((element) => element.innerText.trim() === 'Title')?.control`;
  await waitFor(`${field}?.value === ${JSON.stringify(title)}`, 'the saved title in its field');
  // All of it, so that the typed title replaces the saved one.
  await browser.js(`${field}.select()`);
  await browser.type('Title', corrected);
  await browser.click('Save changes');
  await browser.waitForText('Changes saved.');
  await browser.waitForText(corrected);
  await waitFor(
    `document.querySelector('dialog[open]') === null && document.activeElement === ${rowButton(`Edit link: ${corrected}`)}`,
    'the focus on "Edit link"',
  );

  await browser.open('/games/elden-ring');
  await browser.waitForText(corrected);
  const section = await browser.js(`document.querySelector('app-tutorials-section').innerText`);
  assert.ok(!section.includes(title), 'the old title is still on the page of the game');

  await browser.open('/my-links');
  await waitFor(`!!${rowButton(`Delete link: ${corrected}`)}`, 'the button "Delete link"');
  await browser.js(`${rowButton(`Delete link: ${corrected}`)}.click()`);
  await browser.waitForText(`"${corrected}" is deleted for good.`);
  assert.equal(await browser.js('document.activeElement.textContent.trim()'), 'Keep link');
  // Only the question has a button of exactly this name.
  await browser.click('Delete link');
  await browser.waitForText(`"${corrected}" deleted.`);
  await browser.waitForText('No links yet');
  await waitFor(`document.activeElement === document.querySelector('app-my-links-page h1')`, 'the focus on the heading');

  await browser.open('/games/elden-ring');
  // Rows or the empty box: the list has been read, so nothing is missed in it for being too early.
  await waitFor(
    `!!document.querySelector('app-tutorials-section app-link-row')
      || !!document.querySelector('app-tutorials-section')?.textContent.includes('No tutorials yet')`,
    'the list of the game',
  );
  assert.ok(
    await browser.js(`!document.querySelector('app-tutorials-section').textContent.includes('${hex}')`),
    'the deleted link is still on the page of the game',
  );
});
