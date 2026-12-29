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

test('a signed-in member submits a Wikidata result and the pending game stays private', async () => {
  const member = await joinedMember();
  const { id, title } = fixture.fixtures[0];

  await browser.open('/my-proposals');
  await browser.waitForText('Sign in to continue');
  await browser.js("document.querySelector('main a[href=\"/sign-in\"]').click()");
  await browser.type('Email', member.email);
  await browser.type('Password', member.password);
  await browser.js("document.querySelector('main button[type=submit]').click()");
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
  await browser.type('Search Wikidata for a game', title);
  await browser.click('Search');
  await browser.waitForText(title);
  await browser.click('Propose');
  await browser.waitForText('was proposed for review.');
  await browser.waitForText('Already proposed');

  assert.equal(sql(`select status from public.games where provider_id = '${id}'`), 'proposed');
  await browser.open('/games');
  await browser.waitForText('Elden Ring');
  assert.equal(await browser.js(`document.body.innerText.includes(${JSON.stringify(title)})`), false);
});
