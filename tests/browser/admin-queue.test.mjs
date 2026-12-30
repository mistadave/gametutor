// Reports and proposals reach the admin queue and are decided there, each person in a browser of their own.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, before, test } from 'node:test';

import { openBrowser } from '../../scripts/browser.mjs';
import { serveBuild } from '../../scripts/serve-build.mjs';
import { cleanUp, joinedMember } from '../integration/helpers.mjs';
import { proposalFixture } from '../integration/proposal-fixture.mjs';

let server;
let memberBrowser;
let adminBrowser;
let proposals;

before(async () => {
  proposals = await proposalFixture();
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
    proposals?.close();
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

/** Adds a link to Elden Ring and returns its id. */
async function addLink(author, title) {
  const { data, error } = await author.client.rpc('add_link', {
    p_slug: 'elden-ring', p_url: `https://example.com/${title.replace(' ', '/')}`,
    p_title: title, p_type: 'article', p_language: 'en',
  });
  assert.equal(error, null);
  return data[0].link_id;
}

/** Neither address of the queue opens for a member. */
async function assertNoQueue(browser) {
  for (const path of ['/admin/queue', '/admin/game-proposals']) {
    await browser.open('/games');
    await browser.waitForText('Search games');
    await browser.open(path);
    await browser.waitForText("You can't open this page");
    assert.ok(await browser.js("!document.querySelector('app-admin-queue-page')"), `${path} shows the queue`);
  }
}

test('the report of a member appears in the admin queue, and the tutorial stays public', async () => {
  const author = await joinedMember();
  const member = await joinedMember();
  const admin = await joinedMember({ admin: true });
  const hex = randomBytes(6).toString('hex');
  const title = `Reported ${hex}`;
  const note = `Shows another game ${hex}`;
  await addLink(author, title);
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

  await assertNoQueue(memberBrowser);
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

test('the admin decides on reports in the queue that also holds a pending proposal', async () => {
  const author = await joinedMember();
  const member = await joinedMember();
  const admin = await joinedMember({ admin: true });
  const hex = randomBytes(6).toString('hex');
  const kept = `Dismissed ${hex}`;
  const gone = `Removed ${hex}`;
  const [proposal] = proposals.fixtures;
  const keptId = await addLink(author, kept);
  const goneId = await addLink(author, gone);
  // Two reports of one link: a removal settles both.
  for (const [person, id] of [[member, keptId], [member, goneId], [author, goneId]]) {
    const { error } = await person.client.rpc('report_link', { p_link_id: id, p_reason: 'broken' });
    assert.equal(error, null);
  }
  const { data } = await member.client.auth.getSession();
  const submitted = await fetch(proposals.endpoint, {
    method: 'POST',
    headers: { authorization: `Bearer ${data.session.access_token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'submit', qid: proposal.id }),
  });
  assert.equal(submitted.status, 201);

  const page = adminBrowser;
  const rows = (title) => page.js(`[...document.querySelectorAll('app-open-reports li h3')]
    .filter((heading) => heading.textContent.trim() === ${JSON.stringify(title)}).length`);
  const rowButton = (action, title) =>
    `document.querySelector(${JSON.stringify(`[aria-label="${action}: ${title}"]`)})`;
  const press = (element) => page.js(`(() => { const button = ${element}; button.focus(); button.click(); })()`);
  const inDialog = (text) => `[...document.querySelectorAll('dialog[open] button')]
    .find((button) => button.textContent.trim() === ${JSON.stringify(text)})`;
  const announcement = () =>
    page.js(`document.querySelector('app-admin-queue-page header [role="status"]').textContent.trim()`);
  // Both lists are shorter than a page here, so the total is the number of their rows.
  const assertTotal = async () => {
    const shown = await page.js(`({
      total: document.querySelector('app-admin-queue-page .total').textContent.trim(),
      rows: document.querySelectorAll('app-admin-queue-page li').length,
    })`);
    assert.equal(shown.total, `${shown.rows} ${shown.rows === 1 ? 'item' : 'items'} to review`);
  };
  const assertFocusInReports = async () => assert.ok(
    await page.js("document.activeElement.matches('app-open-reports li button, app-open-reports h2')"),
    'the focus is not on a row or the heading of the reports',
  );

  // The test before may have left its admin signed in.
  await page.open('/games');
  await page.waitForText('Search games');
  await page.js('localStorage.clear()');
  await signIn(page, admin);
  // The address from before the queue.
  await page.open('/admin/game-proposals');
  await page.waitForText(proposal.title);
  await page.waitForText('to review');
  await page.waitForText(kept);
  assert.equal(await page.js('location.pathname'), '/admin/queue');
  assert.equal(await page.js(`document.querySelector('header a[aria-current="page"]').textContent.trim()`), 'Admin queue');
  assert.equal(await rows(gone), 2);
  await assertTotal();

  await press(rowButton('Dismiss report', kept));
  await press(inDialog('Keep report open'));
  assert.ok(await page.js(`new Promise((done) => setTimeout(() => done(
    document.activeElement === ${rowButton('Dismiss report', kept)}), 100))`), 'the focus did not return');
  await press(rowButton('Dismiss report', kept));
  await press(inDialog('Dismiss report'));
  await page.waitForText('Report dismissed.');
  assert.match(await announcement(), /^Report dismissed\. \d+ items? to review\.$/);
  assert.equal(await rows(kept), 0);
  await assertFocusInReports();
  await assertTotal();

  await press(rowButton('Remove link', gone));
  await page.type('Reason', 'Off topic');
  await page.js("document.querySelector('dialog[open] button[type=submit]').click()");
  await page.waitForText('Link removed.');
  assert.match(await announcement(), /^Link removed\. \d+ items? to review\.$/);
  assert.equal(await rows(gone), 0);
  await assertFocusInReports();
  await assertTotal();

  await page.open('/games/elden-ring');
  await page.waitForText(kept);
  assert.ok(!(await page.js('document.body.innerText')).includes(`Report link: ${gone}`));
  await memberBrowser.open('/games/elden-ring');
  await memberBrowser.waitForText(kept);
  assert.ok(!(await memberBrowser.js('document.body.innerText')).includes(gone), 'the removed link is public');
});
