// Hidden games over HTTP, against the running local stack: the admin hides a game and shows it again.
//
//   node --test tests/integration/game-visibility.test.mjs
import assert from 'node:assert/strict';
import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';

import { cleanUp, client, joinedMember, openSql, sql } from './helpers.mjs';

const game = { id: randomUUID(), slug: `zz-hidden-${randomBytes(6).toString('hex')}` };
let author;
let voter;
let admin;
let linkId;

before(async () => {
  [author, voter, admin] = [await joinedMember(), await joinedMember(), await joinedMember({ admin: true })];
  sql(`insert into public.games (id, slug, name, provider, provider_id, status) values
    ('${game.id}', '${game.slug}', 'Hidden fixture', 'wikidata', 'Q99${randomInt(1e12)}', 'approved');`);
  const added = await addLink(author, 'first');
  assert.equal(added.error, null);
  linkId = added.data[0].link_id;
  assert.equal((await vote(voter)).error, null);
});

after(() => {
  // The links of the game belong to the people, so they go first.
  cleanUp();
  sql(`delete from public.games where id = '${game.id}';`);
});

const addLink = (who, page) => who.client.rpc('add_link', {
  p_slug: game.slug, p_url: `https://example.com/${game.slug}/${page}`, p_title: page,
  p_type: 'article', p_language: 'en',
});

const vote = (who) => who.client.rpc('set_link_vote', { p_id: linkId, p_voted: true });

const report = (who) => who.client.rpc('report_link', { p_link_id: linkId, p_reason: 'broken' });

const setHidden = (who, hidden) => who.rpc('admin_set_game_hidden', { p_id: game.id, p_hidden: hidden });

/** What a visitor gets of the game: its catalogue row, links, link count and ranking. */
async function publicView() {
  const visitor = client();
  const answers = await Promise.all([
    visitor.from('games').select('slug').eq('slug', game.slug),
    visitor.rpc('game_links', { p_slug: game.slug }),
    visitor.rpc('link_counts').eq('slug', game.slug),
    visitor.rpc('game_link_rankings').eq('slug', game.slug),
  ]);
  assert.deepEqual(answers.map(({ error }) => error), [null, null, null, null]);
  const [games, links, counts, rankings] = answers.map(({ data }) => data);
  return { games: games.length, links: links.map(({ id, upvotes }) => ({ id, upvotes })), counts, rankings };
}

test('only the admin hides a game, and showing it brings back the same link and vote', async () => {
  const shown = await publicView();
  assert.deepEqual(shown.links, [{ id: linkId, upvotes: 1 }]);
  assert.deepEqual([shown.games, shown.counts.length, shown.rankings.length], [1, 1, 1]);

  for (const other of [client(), author.client]) {
    const refused = [
      await setHidden(other, true),
      await other.rpc('admin_hidden_games'),
      await other.rpc('admin_hidden_game', { p_slug: game.slug }),
      await other.rpc('admin_hidden_game_links', { p_slug: game.slug }),
    ];
    assert.deepEqual(refused.map(({ error }) => error?.code), ['42501', '42501', '42501', '42501']);
  }
  assert.deepEqual(await publicView(), shown);

  assert.equal((await setHidden(admin.client, true)).error, null);
  assert.deepEqual(await publicView(), { games: 0, links: [], counts: [], rankings: [] });
  assert.deepEqual((await admin.client.from('games').select('slug').eq('slug', game.slug)).data, []);
  const listed = (await admin.client.rpc('admin_hidden_games')).data.filter(({ id }) => id === game.id);
  assert.equal(listed.length, 1);
  assert.deepEqual((await admin.client.rpc('admin_hidden_game', { p_slug: game.slug })).data, listed);
  const kept = (await admin.client.rpc('admin_hidden_game_links', { p_slug: game.slug })).data;
  assert.deepEqual(kept.map(({ id, upvotes }) => ({ id, upvotes })), shown.links);
  const own = (await author.client.rpc('my_links')).data;
  assert.deepEqual(own.map(({ id, upvotes }) => ({ id, upvotes })), shown.links);

  assert.equal((await setHidden(admin.client, false)).error, null);
  assert.deepEqual(await publicView(), shown);
});

test('contributions wait for a hiding that is under way, and are then refused', async () => {
  const hiding = openSql();
  try {
    await hiding.run(`begin;
      set local role authenticated;
      set local request.jwt.claims = '{"sub":"${admin.userId}","role":"authenticated"}';
      select public.admin_set_game_hidden('${game.id}', true);`);
    const answers = Promise.all([addLink(voter, 'late'), vote(voter), report(voter)]);
    await sleep(500);
    await hiding.run('commit;');
    const refused = (await answers).map(({ error }) => error?.message);
    assert.deepEqual(refused, ['no_such_game', 'no_such_link', 'no_such_link']);
  } finally {
    hiding.close();
  }
  assert.equal((await setHidden(admin.client, false)).error, null);
});
