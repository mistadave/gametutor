// Tutorial links over HTTP with the public key: a member's link reaches the database through its
// checked function and a visitor reads it, and two members at the same moment make one link.
//
//   node --test tests/integration/tutorials.test.mjs
//
// No check here may print a token or a session: a failed assertion shows its values.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, test } from 'node:test';
import { setTimeout } from 'node:timers/promises';

import { cleanUp, client, joinedMember, openSql, sql } from './helpers.mjs';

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

  // The first member's call stays in an open transaction, so the second one surely overlaps it.
  const psql = openSql();
  try {
    const rows = await psql.run(`begin;
      select set_config('request.jwt.claims', '{"sub":"${first.userId}","role":"authenticated"}', true);
      set local role authenticated;
      select 'pid', pg_backend_pid();
      select outcome, link_id from public.add_link('${GAME}', 'https://${path}', 'Same guide', 'article', 'en');`);
    const [, pid] = rows.find((row) => row.startsWith('pid|')).split('|');
    const [outcome, linkId] = rows.at(-1).split('|');
    assert.equal(outcome, 'added');

    let answered = false;
    const answer = second.client
      .rpc('add_link', { p_slug: GAME, p_url: `http://www.${path}/`, p_title: 'Same guide', p_type: 'article', p_language: 'en' })
      .then((result) => {
        answered = true;
        return result;
      });
    const waiting = () => sql(`select count(*) from pg_stat_activity where ${Number(pid)} = any(pg_blocking_pids(pid))`);
    for (let tries = 0; tries < 50 && !answered && waiting() === '0'; tries++) await setTimeout(100);
    assert.equal(answered, false, 'the second member got an answer while the first call was still open');
    assert.equal(waiting(), '1', 'the second member does not wait for the first');

    await psql.run('commit;');
    const { data, error } = await answer;
    assert.equal(error, null, 'the second member cannot add the link');
    assert.equal(data[0].outcome, 'listed');
    assert.equal(data[0].link_id, linkId, 'the two answers name different links');
    assert.equal(sql(`select count(*) from private.links where url like '%${path}%'`), '1');
  } finally {
    psql.close();
  }
});

test('overlapping submissions by one member cannot exceed the hourly limit', async () => {
  const member = await joinedMember();
  const path = `https://example.com/${randomBytes(8).toString('hex')}`;
  const psql = openSql();
  try {
    const rows = await psql.run(`begin;
      select set_config('request.jwt.claims', '{"sub":"${member.userId}","role":"authenticated"}', true);
      set local role authenticated;
      select 'pid', pg_backend_pid();
      select outcome from generate_series(1, 10) n
        cross join lateral public.add_link('${GAME}', '${path}/' || n, 'Guide', 'article', 'en');`);
    const [, pid] = rows.find((row) => row.startsWith('pid|')).split('|');
    assert.equal(rows.filter((row) => row === 'added').length, 10);

    const answer = member.client.rpc('add_link', {
      p_slug: GAME, p_url: `${path}/11`, p_title: 'Guide', p_type: 'article', p_language: 'en',
    }).then((result) => result);
    const waiting = () => sql(`select count(*) from pg_stat_activity where ${Number(pid)} = any(pg_blocking_pids(pid))`);
    for (let tries = 0; tries < 50 && waiting() === '0'; tries++) await setTimeout(100);
    assert.equal(waiting(), '1', 'the overlapping submission waits for the account lock');

    await psql.run('commit;');
    const { status, error } = await answer;
    assert.equal(status, 429);
    assert.equal(error?.code, 'PT429');
    assert.equal(sql(`select count(*) from private.links where url like '${path}/%'`), '10');
  } finally {
    psql.close();
  }
});

test('concurrent requests for the same vote leave one vote that a member can withdraw', async () => {
  const author = await joinedMember();
  const voter = await joinedMember();
  const url = `https://example.com/vote/${randomBytes(8).toString('hex')}`;
  const added = await author.client.rpc('add_link', {
    p_slug: GAME, p_url: url, p_title: 'A guide to vote on', p_type: 'article', p_language: 'en',
  });
  assert.equal(added.error, null);
  const id = added.data[0].link_id;
  const votes = await Promise.all([true, true].map((p_voted) =>
    voter.client.rpc('set_link_vote', { p_id: id, p_voted }),
  ));
  for (const result of votes) {
    assert.equal(result.error, null);
    assert.deepEqual(result.data, [{ upvotes: 1, voted: true }]);
  }

  const visitor = client();
  const read = async () => {
    const { data, error } = await visitor.rpc('game_links', { p_slug: GAME });
    assert.equal(error, null);
    return data.find((link) => link.id === id);
  };
  const publicLink = await read();
  assert.equal(publicLink.upvotes, 1);
  assert.equal(publicLink.voted, false);
  assert.equal(publicLink.can_vote, false);

  const removed = await voter.client.rpc('set_link_vote', { p_id: id, p_voted: false });
  assert.equal(removed.error, null);
  assert.equal((await read()).upvotes, 0);
});
