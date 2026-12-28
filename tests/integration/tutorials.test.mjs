// The first half of the tracer: a member's link reaches the database through its checked function,
// and a visitor reads it from outside, over HTTP with the public key.
//
//   node --test tests/integration/tutorials.test.mjs
//
// No check here may print a token or a session: a failed assertion shows its values.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, test } from 'node:test';

import { cleanUp, client, joinedMember } from './helpers.mjs';

after(cleanUp);

const GAME = 'counter-strike-2';

test('a member adds a link and a visitor reads it', async () => {
  const member = await joinedMember();
  const url = `https://example.com/${randomBytes(8).toString('hex')}`;

  const added = await member.client.rpc('add_link', {
    p_slug: GAME,
    p_url: url,
    p_title: 'A guide of the member',
    p_type: 'article',
    p_language: 'en',
    p_tags: ['guide'],
    p_description: 'Written by a member.',
  });
  assert.equal(added.error, null, 'the member cannot add a link');
  assert.equal(added.data.length, 1);
  assert.equal(added.data[0].outcome, 'added');
  assert.equal(added.data[0].link_title, 'A guide of the member');

  const visitor = client();
  const links = await visitor.rpc('game_links', { p_slug: GAME });
  assert.equal(links.error, null, 'a visitor cannot read the links');
  assert.ok(links.data.length > 0, 'the game shows no links');

  const [first] = links.data;
  assert.equal(first.id, added.data[0].link_id, 'the new link is not the newest');
  assert.equal(first.url, url);
  assert.equal(first.title, 'A guide of the member');
  assert.equal(first.type, 'article');
  assert.equal(first.language, 'en');
  assert.equal(first.pseudonym, member.pseudonym);

  // Nothing about the member's account travels with the link.
  const columns = Object.keys(first);
  assert.deepEqual(
    columns.filter((name) => /user|author|email|member/i.test(name)),
    [],
    'a column names the member',
  );
  for (const [name, value] of Object.entries(first)) {
    assert.notEqual(value, member.userId, `column ${name} holds the user id`);
    assert.notEqual(value, member.email, `column ${name} holds the email address`);
  }
});
