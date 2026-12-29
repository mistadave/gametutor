// Links on the page of a game, against the local stack: a member adds them, a visitor reads them.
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

test('a member adds a link in the dialog, is led to it on a second try, and a visitor sees it', async () => {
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
  await browser.type('Tags (optional)', `Boss, ${hex},  BOSS`);
  await browser.type('Description (optional)', `All about ${hex}.`);
  await browser.js("document.querySelector('dialog[open] button[type=submit]').click()");
  await browser.waitForText(title);
  await browser.waitForText('Link added.');

  assert.ok(await browser.js(`document.querySelector('dialog[open]') === null`), 'the dialog is still open');
  assert.ok(
    await browser.js(`document.activeElement.innerText.startsWith(${JSON.stringify(title)})`),
    'the new title does not have the focus',
  );
  // textContent: the look of a tag may change the case of its innerText.
  const row = await browser.js(`document.activeElement.closest('li').textContent`);
  assert.ok(row.includes(`All about ${hex}.`), 'the description is not in the row');
  assert.ok(row.includes('boss') && !row.includes('BOSS'), 'the tags are not in the row, or not cleaned');

  // The same address in another spelling.
  const again = `http://www.example.com/${hex}/dialog/`;
  await browser.click('Add link');
  await browser.waitForText('Add a link for Elden Ring');
  await browser.type('Address', again);
  await browser.type('Title', `Again ${hex}`);
  await choose('Type', 'video');
  await choose('Language', 'de');
  await browser.js("document.querySelector('dialog[open] button[type=submit]').click()");
  await browser.waitForText(`This address is already listed for this game as "${title}".`);
  await browser.click('Show the link');
  // The dialog closes, and only then the title can take the focus.
  await waitFor(
    `document.querySelector('dialog[open]') === null && document.activeElement.innerText.startsWith(${JSON.stringify(title)})`,
    'the focus on the title of the listed link',
  );
  assert.ok(
    await browser.js(`!document.querySelector('app-tutorials-section ul').innerText.includes('Again ${hex}')`),
    'the second try added a link',
  );

  const address = () => browser.js(`document.querySelector('app-link-form-dialog input[type=url]').value`);
  assert.equal(await address(), again, 'the typed address was not kept');
  // Another game, without leaving the portal: its form is empty.
  await browser.js(`history.pushState(null, '', '/games/baldurs-gate-3'); dispatchEvent(new PopStateEvent('popstate'))`);
  await waitFor(
    `document.querySelector('app-link-form-dialog h2')?.textContent.includes("Baldur's Gate 3")`,
    'the form of the other game',
  );
  assert.equal(await address(), '', 'the other game has the typed address of the first one');

  await browser.click('Sign out');
  await browser.waitForText('Sign in');
  await browser.open('/games/elden-ring');
  await browser.waitForText(title);
  const section = await browser.js(`document.querySelector('app-tutorials-section').innerText`);
  assert.ok(section.includes(pseudonym), 'the pseudonym of the member is not shown');
  assert.ok(await browser.js(`localStorage.getItem('gametutor-auth') === null`), 'the visitor is still signed in');
});

test('a member adds a YouTube video with the title from YouTube', async () => {
  const { email, password } = await joinedMember();
  // Eleven characters, as YouTube gives them, and new with every run.
  const id = randomBytes(9).toString('base64url').slice(0, 11);
  const title = `Video ${randomBytes(6).toString('hex')}`;

  await browser.open('/games/elden-ring');
  await browser.click('Sign in');
  await browser.type('Email', email);
  await browser.type('Password', password);
  await browser.js("document.querySelector('main button[type=submit]').click()");
  await browser.waitForText('Add link');
  await browser.click('Add link');
  await browser.waitForText('Add a link for Elden Ring');
  // The test never reaches YouTube: its requests get a made-up answer.
  await browser.js(`(() => {
    const real = window.fetch;
    window.asked = [];
    window.fetch = (input, init) => {
      if (!String(input).startsWith('https://www.youtube.com/oembed')) return real.call(window, input, init);
      window.asked.push(String(input));
      const body = JSON.stringify({ title: ${JSON.stringify(title)} });
      return Promise.resolve(new Response(body, { headers: { 'Content-Type': 'application/json' } }));
    };
  })()`);
  await browser.type('Address', `https://youtu.be/${id}?si=abc`);
  await browser.waitForText('Title filled in from YouTube. You can change it.');

  const field = `[...document.querySelectorAll('dialog[open] label')]
    .find((element) => element.innerText.trim() === 'Title').control.value`;
  assert.equal(await browser.js(field), title, 'the title is not in the field');
  const plain = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
  assert.deepEqual(await browser.js('window.asked'), [`https://www.youtube.com/oembed?format=json&url=${plain}`]);

  await browser.js(`(() => {
    for (const [index, value] of ['video', 'en'].entries()) {
      const select = document.querySelectorAll('dialog[open] select')[index];
      select.value = value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
    document.querySelector('dialog[open] button[type=submit]').click();
  })()`);
  await browser.waitForText('Link added.');
  assert.ok(
    await browser.js(`document.activeElement.innerText.startsWith(${JSON.stringify(title)})`),
    'the title is not in the row',
  );
  await browser.click('Sign out');
  await browser.waitForText('Sign in');
});

test('a filtered list keeps the way back to the search, and its address opens the same list again', async () => {
  const member = await joinedMember();
  const hex = randomBytes(6).toString('hex');
  const video = { url: `https://example.com/${hex}/video`, title: `Video ${hex}`, type: 'video' };
  const article = { url: `https://example.com/${hex}/article`, title: `Article ${hex}`, type: 'article' };
  for (const link of [video, article]) {
    const { error } = await member.client.rpc('add_link', {
      p_slug: 'elden-ring',
      p_url: link.url,
      p_title: link.title,
      p_type: link.type,
      p_language: 'en',
    });
    assert.equal(error, null);
  }
  const listed = (title) => `document.querySelector('app-tutorials-section').textContent.includes('${title}')`;
  const pressed = `[...document.querySelectorAll('app-filter-group button[aria-pressed="true"]')]
    .map((button) => button.textContent.trim()).join()`;

  await browser.open('/games');
  await browser.type('Search games', 'elden');
  await waitFor(`location.search === '?q=elden'`, 'the search in the address');
  await browser.js(`document.querySelector('app-game-tile a').click()`);
  await browser.waitForText(article.title);
  await browser.click('Video');
  await waitFor(`location.search === '?type=video' && !${listed(article.title)}`, 'the filtered list');
  await browser.click('Back to games');
  await waitFor(`location.pathname === '/games' && location.search === '?q=elden'`, 'the way back to the search');
  await waitFor(`document.querySelector('input[type=search]')?.value === 'elden'`, 'the search in its field');

  await browser.open('/games/elden-ring?type=video&language=en');
  await browser.waitForText(video.title);
  assert.equal(await browser.js(pressed), 'Video,English', 'the filters of the address are not pressed');
  assert.ok(await browser.js(`!${listed(article.title)}`), 'the filter of the address does not filter');
});

test('the admin removes a link with a reason and restores it, and only its author reads the reason', async () => {
  const member = await joinedMember();
  const admin = await joinedMember({ admin: true });
  const hex = randomBytes(6).toString('hex');
  const title = `Bad ${hex}`;
  const reason = `Off topic ${hex}`;
  const { error } = await member.client.rpc('add_link', {
    p_slug: 'elden-ring',
    p_url: `https://example.com/${hex}/bad`,
    p_title: title,
    p_type: 'article',
    p_language: 'en',
  });
  assert.equal(error, null);

  const signIn = async ({ email, password }) => {
    await browser.open('/sign-in');
    await browser.type('Email', email);
    await browser.type('Password', password);
    await browser.js("document.querySelector('main button[type=submit]').click()");
    await browser.waitForText('Search games');
  };
  const signOut = async () => {
    await browser.click('Sign out');
    await browser.waitForText('Sign in');
  };
  const page = () => browser.js(`document.querySelector('app-tutorials-section').textContent`);
  /** Rows or the empty box: the list has been read, so nothing is missed in it for being too early. */
  const openGame = async () => {
    await browser.open('/games/elden-ring');
    await waitFor(
      `!!document.querySelector('app-tutorials-section app-link-row')
        || !!document.querySelector('app-tutorials-section')?.textContent.includes('No tutorials yet')`,
      'the list of the game',
    );
  };
  const rowButton = (name) =>
    `[...document.querySelectorAll('app-tutorials-section li button')]
      .find((button) => button.textContent.trim() === ${JSON.stringify(`${name}: ${title}`)})`;
  const removedSection = `document.querySelector('section[aria-labelledby="removed-heading"]')`;

  await signIn(admin);
  await openGame();
  await waitFor(`!!${rowButton('Remove link')}`, 'the button "Remove link"');
  await browser.js(`${rowButton('Remove link')}.click()`);
  await browser.waitForText(`"${title}" disappears for visitors.`);
  await browser.type('Reason', reason);
  await browser.js("document.querySelector('app-remove-link-dialog button[type=submit]').click()");
  await browser.waitForText(`"${title}" removed.`);
  await waitFor(`${removedSection}?.textContent.includes('${reason}')`, 'the link under "Removed links"');
  await waitFor(`document.activeElement === document.querySelector('#tutorials-heading')`, 'the focus on the heading');

  // Signed out on the same page: the removed link goes with the admin.
  await signOut();
  assert.ok(!(await page()).includes(hex), 'the removed link stayed on the page after signing out');
  await openGame();
  assert.ok(!(await page()).includes(hex), 'a visitor sees the removed link');

  await signIn(member);
  await browser.click('My links');
  await browser.waitForText(`Reason: ${reason}`);
  await signOut();

  await signIn(admin);
  await openGame();
  await waitFor(`!!${rowButton('Restore link')}`, 'the button "Restore link"');
  await browser.js(`${rowButton('Restore link')}.click()`);
  await browser.waitForText(`"${title}" restored.`);
  await waitFor(
    `document.activeElement.tagName === 'H3' && document.activeElement.textContent.includes('${title}')`,
    'the focus on the restored title',
  );
  assert.ok(await browser.js(`!${removedSection}?.textContent.includes('${hex}')`), 'the link is still listed as removed');
  await signOut();
  await openGame();
  assert.ok((await page()).includes(title), 'a visitor does not see the restored link');
  assert.ok(!(await page()).includes(reason), 'a visitor reads the reason of the removal');
});

test('a member upvotes a tutorial and can open the ranked catalogue', async () => {
  const author = await joinedMember();
  const voter = await joinedMember();
  const hex = randomBytes(6).toString('hex');
  const titles = [`Older ${hex}`, `Newer ${hex}`];
  for (const [index, title] of titles.entries()) {
    const { error } = await author.client.rpc('add_link', {
      p_slug: 'elden-ring', p_url: `https://example.com/${hex}/${index}`,
      p_title: title, p_type: 'article', p_language: 'en',
    });
    assert.equal(error, null);
  }

  await browser.open('/sign-in');
  await browser.type('Email', voter.email);
  await browser.type('Password', voter.password);
  await browser.js("document.querySelector('main button[type=submit]').click()");
  await browser.waitForText('Search games');
  await browser.open('/games/elden-ring');
  const control = `[...document.querySelectorAll('button[data-vote]')].find(button =>
    button.closest('li').querySelector('h3 a > span').textContent.trim() === ${JSON.stringify(titles[0])})`;
  await waitFor(`!!${control}`, 'the upvote control');
  await browser.js(`(() => { const button = ${control}; button.focus(); button.click(); })()`);
  await waitFor(`${control}?.getAttribute('aria-pressed') === 'true'`, 'the confirmed upvote');
  assert.ok(await browser.js(`document.activeElement === ${control}`), 'the upvote lost focus');
  const page = await browser.js("document.querySelector('app-tutorials-section').innerText");
  assert.ok(page.indexOf(titles[0]) < page.indexOf(titles[1]), 'the voted tutorial did not rise above the newer one');

  await browser.open('/games?sort=popular');
  await waitFor("document.querySelector('main select')?.value === 'popular' && !!document.querySelector('app-game-tile')",
    'the selected catalogue sort');
  await browser.js(`(() => {
    const select = document.querySelector('main select');
    select.value = 'trending';
    select.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await waitFor("new URLSearchParams(location.search).get('sort') === 'trending'", 'the trending address');
  await browser.click('Sign out');
});
