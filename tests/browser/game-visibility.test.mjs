// The admin hides a game and shows it again, and a visitor sees it go and come back.
import assert from 'node:assert/strict';
import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';

import { openBrowser } from '../../scripts/browser.mjs';
import { serveBuild } from '../../scripts/serve-build.mjs';
import { cleanUp, joinedMember, sql } from '../integration/helpers.mjs';

// A game of its own, so that no other test loses a game if this one stops half way.
const hex = randomBytes(6).toString('hex');
const game = { id: randomUUID(), slug: `zz-visibility-${hex}`, name: `Visibility ${hex}` };
const path = `/games/${game.slug}`;
let server;
let adminBrowser;
let visitorBrowser;

before(async () => {
  sql(`insert into public.games (id, slug, name, provider, provider_id, status) values
    ('${game.id}', '${game.slug}', '${game.name}', 'wikidata', 'Q99${randomInt(1e12)}', 'approved');`);
  server = await serveBuild();
  adminBrowser = await openBrowser(server.base);
  visitorBrowser = await openBrowser(server.base);
});

after(async () => {
  try {
    await adminBrowser?.close();
    await visitorBrowser?.close();
  } finally {
    server?.close();
    // The links of the game belong to the people, so they go first.
    cleanUp();
    sql(`delete from public.games where id = '${game.id}';`);
  }
});

/** For what is not text on the page, such as the address or the focus. */
async function waitFor(browser, expression, what) {
  for (const end = Date.now() + 15_000; !(await browser.js(expression)); await sleep(100)) {
    assert.ok(Date.now() < end, `${what} did not happen`);
  }
}

const tile = `document.querySelector('a[href="${path}"]')`;
const focusedButton = (name) => `document.activeElement.textContent.trim() === ${JSON.stringify(name)}`;

test('a hidden game leaves the public catalogue, and returns with its tutorial', async () => {
  const author = await joinedMember();
  const admin = await joinedMember({ admin: true });
  const title = `Kept ${hex}`;
  const { error } = await author.client.rpc('add_link', {
    p_slug: game.slug, p_url: `https://example.com/${hex}`, p_title: title, p_type: 'article', p_language: 'en',
  });
  assert.equal(error, null);

  const page = adminBrowser;
  await page.open('/sign-in');
  await page.type('Email', admin.email);
  await page.type('Password', admin.password);
  await page.js("document.querySelector('main button[type=submit]').click()");
  await page.waitForText('Hidden games');
  await page.type('Search games', hex);
  await waitFor(page, `location.search === '?q=${hex}' && !!${tile}`, 'the search');

  await page.js(`${tile}.click()`);
  await page.waitForText(title);
  await page.click('Hide game');
  await page.waitForText(`${game.name} will disappear from the public catalogue.`);
  await page.js("document.querySelector('dialog[open] button.danger').click()");
  await page.waitForText('Hidden from the public catalogue');
  await waitFor(page, `!document.querySelector('dialog[open]') && ${focusedButton('Show game')}`, 'the focus on "Show game"');
  await page.click('Back to games');
  await waitFor(page, `location.search === '?q=${hex}'`, 'the way back to the search');
  await page.waitForText('No games found');

  await visitorBrowser.open(`/games?q=${hex}`);
  await visitorBrowser.waitForText('No games found');
  await visitorBrowser.open(path);
  await visitorBrowser.waitForText('Game not found');
  assert.ok(!(await visitorBrowser.js('document.body.innerText')).includes(title), 'a visitor reads the tutorial');

  await page.click('Hidden games');
  await waitFor(page, `location.search === '?q=${hex}&view=hidden' && !!${tile}`, 'the hidden game');
  await page.js(`${tile}.click()`);
  await page.waitForText(title);
  await page.waitForText('Hidden from the public catalogue');
  assert.ok(await page.js(`!document.querySelector('button[data-report]')`), 'a hidden game offers reports');
  await page.click('Show game');
  await page.waitForText('Game is visible again.');
  await waitFor(page, focusedButton('Hide game'), 'the focus on "Hide game"');
  await page.click('Back to games');
  await waitFor(
    page,
    `location.search === '?q=${hex}&view=hidden' && !${tile} && !!document.querySelector('app-status-message')`,
    'the way back to the hidden view without the game',
  );
  await page.click('Public games');
  await waitFor(page, `!!${tile}`, 'the game in the public view');

  await visitorBrowser.open(path);
  await visitorBrowser.waitForText(title);
});
