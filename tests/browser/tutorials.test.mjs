// A visitor reads the links of a member, the newest first, against the local stack.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, test } from 'node:test';

import { openBrowser } from '../../scripts/browser.mjs';
import { serveBuild } from '../../scripts/serve-build.mjs';
import { cleanUp, joinedMember } from '../integration/helpers.mjs';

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

  server = await serveBuild();
  browser = await openBrowser(server.base);
  await browser.open('/games/elden-ring');
  await browser.waitForText(second.title);

  const section = await browser.js(`document.querySelector('app-tutorials-section').innerText`);
  assert.ok(section.includes(first.title), 'the first link is not listed');
  assert.ok(section.includes(second.title), 'the second link is not listed');
  assert.ok(section.indexOf(second.title) < section.indexOf(first.title), 'the newest link is not first');
  assert.ok(section.includes(member.pseudonym), 'the pseudonym of the member is not shown');
});
