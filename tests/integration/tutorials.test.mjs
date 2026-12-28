// Tutorial links over HTTP with the public key: a member's link reaches the database through its
// checked function and a visitor reads it, and two members at the same moment make one link.
//
//   node --test tests/integration/tutorials.test.mjs
//
// No check here may print a token or a session: a failed assertion shows its values.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, test } from 'node:test';

import { cleanUp, client, joinedMember, sql } from './helpers.mjs';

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

test('two members who add one address at the same moment make one link', async () => {
  const first = await joinedMember();
  const second = await joinedMember();
  const path = `example.com/${randomBytes(8).toString('hex')}`;
  const add = (member, url) =>
    member.client.rpc('add_link', { p_slug: GAME, p_url: url, p_title: 'Same guide', p_type: 'article', p_language: 'en' });

  const answers = await Promise.all([add(first, `https://${path}`), add(second, `http://www.${path}/`)]);

  for (const { error } of answers) assert.equal(error, null, 'a member cannot add the link');
  const rows = answers.map(({ data }) => data[0]);
  assert.deepEqual(rows.map((row) => row.outcome).sort(), ['added', 'listed']);
  assert.equal(rows[0].link_id, rows[1].link_id, 'the two answers name different links');
  assert.equal(sql(`select count(*) from private.links where url like '%${path}%'`), '1');
});
