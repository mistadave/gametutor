import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

import { openBrowser } from '../../scripts/browser.mjs';
import { serveBuild } from '../../scripts/serve-build.mjs';
import { cleanUp, joinedMember, sql } from '../integration/helpers.mjs';
import { proposalFixture } from '../integration/proposal-fixture.mjs';

let server;
let browser;
let fixture;

before(async () => {
  fixture = await proposalFixture();
  server = await serveBuild();
  browser = await openBrowser(server.base);
});

after(async () => {
  try {
    await browser?.close();
  } finally {
    server?.close();
    fixture?.close();
    cleanUp();
  }
});

async function signIn(member) {
  await browser.type('Email', member.email);
  await browser.type('Password', member.password);
  await browser.js("document.querySelector('main button[type=submit]').click()");
}

async function searchFor(title) {
  await browser.type('Search Wikidata for a game', title);
  await browser.click('Search');
  await browser.waitForText(title);
}

async function submit(title) {
  await searchFor(title);
  await browser.js(`document.querySelector('[aria-label="Search results"] button').click()`);
  await browser.waitForText(`${title} was proposed for review.`);
}

test('members submit games and an admin approves or rejects them through the portal', async () => {
  const member = await joinedMember();
  const admin = await joinedMember({ admin: true });
  const [first, second] = fixture.fixtures;
  const reason = 'Already covered by the base game';

  await browser.open('/my-proposals');
  await browser.waitForText('Sign in to continue');
  await browser.js("document.querySelector('main a[href=\"/sign-in\"]').click()");
  await signIn(member);
  await browser.click('My proposals');
  await browser.js(`(() => {
    const fetchOriginal = window.fetch.bind(window);
    window.fetch = (input, init) => {
      const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url, location.href);
      if (url.pathname !== '/functions/v1/game-proposals') return fetchOriginal(input, init);
      const endpoint = ${JSON.stringify(fixture.endpoint)};
      return fetchOriginal(input instanceof Request ? new Request(endpoint, input) : endpoint, init);
    };
  })()`);
  await submit(first.title);
  await browser.waitForText('Already proposed');
  assert.equal(sql(`select status from public.games where provider_id = '${first.id}'`), 'proposed');

  await browser.js(`(() => {
    const field = document.querySelector('input[type=search]');
    field.value = '';
    field.dispatchEvent(new Event('input'));
  })()`);
  await submit(second.title);
  await browser.open('/games');
  await browser.waitForText('Elden Ring');
  assert.equal(await browser.js(`document.body.innerText.includes(${JSON.stringify(first.title)})`), false);

  await browser.click('Sign out');
  await browser.click('Sign in');
  await signIn(admin);
  await browser.click('Admin queue');
  await browser.waitForText(second.title);
  await browser.waitForText('to review');
  const action = (label, title) => browser.js(`document.querySelector(
    ${JSON.stringify(`[aria-label="${label} ${title}"]`)}
  ).click()`);
  await action('Approve', first.title);
  await browser.waitForText(`${first.title}: Approved.`);
  await action('Reject', second.title);
  await browser.type('Rejection reason', reason);
  await browser.click('Reject proposal');
  await browser.waitForText(`${second.title}: Rejected.`);
  assert.ok(await browser.js(`document.activeElement.matches(
    'app-review-proposals-page li a, app-review-proposals-page h2')`), 'the focus left the proposals');
  assert.match(await browser.js('document.querySelector(\'app-admin-queue-page header [role="status"]\').textContent'),
    / \d+ items? to review\./);

  await browser.click('Sign out');
  await browser.click('Sign in');
  await signIn(member);
  await browser.click('My proposals');
  await browser.waitForText(reason);
  await browser.click(first.title);
  await browser.waitForText('View on Wikidata');
  assert.ok(await browser.js(`location.pathname.startsWith('/games/') && document.querySelector('h1').textContent.includes(${JSON.stringify(first.title)})`));
});
