// Reports of tutorial links over HTTP, against the running local stack: a member reports, the admin reads.
//
//   node --test tests/integration/link-reports.test.mjs
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, before, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';

import { cleanUp, client, joinedMember, openSql } from './helpers.mjs';

let author;
let member;
let admin;

before(async () => {
  [author, member, admin] = [await joinedMember(), await joinedMember(), await joinedMember({ admin: true })];
});

after(cleanUp);

async function addLink() {
  const hex = randomBytes(6).toString('hex');
  const link = { url: `https://example.com/${hex}/report`, title: `Report ${hex}` };
  const { data, error } = await author.client.rpc('add_link', {
    p_slug: 'elden-ring', p_url: link.url, p_title: link.title, p_type: 'article', p_language: 'en',
  });
  assert.equal(error, null);
  return { ...link, id: data[0].link_id };
}

const report = (id, note) => member.client.rpc('report_link', { p_link_id: id, p_reason: 'broken', p_note: note });

async function queued(id) {
  const { data, error } = await admin.client.rpc('admin_open_link_reports');
  assert.equal(error, null);
  return data.filter((row) => row.link_id === id);
}

test('the report of a member reaches the admin, and the link stays public', async () => {
  const link = await addLink();
  const note = `The page is gone ${link.title}`;

  // Both at once: one is stored, the other one is answered with it.
  const answers = await Promise.all([report(link.id, note), report(link.id, note)]);
  assert.deepEqual(answers.map(({ error }) => error), [null, null]);
  assert.deepEqual(answers.map(({ data }) => data[0].outcome).sort(), ['already_reported', 'reported']);
  const id = answers[0].data[0].report_id;
  assert.equal(answers[1].data[0].report_id, id);

  const rows = await queued(link.id);
  assert.equal(rows.length, 1);
  const { created_at, ...row } = rows[0];
  assert.ok(Date.parse(created_at));
  assert.deepEqual(row, {
    report_id: id, link_id: link.id, link_title: link.title, game_name: 'Elden Ring', reason: 'broken', note,
  });

  const { data, error } = await client().rpc('game_links', { p_slug: 'elden-ring' });
  assert.equal(error, null);
  assert.ok(data.some((entry) => entry.id === link.id), 'the reported link is no longer public');
  assert.equal((await member.client.rpc('admin_open_link_reports')).error?.code, '42501');
  assert.equal((await client().rpc('report_link', { p_link_id: link.id, p_reason: 'spam' })).error?.code, '42501');
});

test('a report waits for a removal that is under way, and is then refused', async () => {
  const link = await addLink();
  const removal = openSql();
  try {
    await removal.run(`begin;
      update private.links set removed_at = now(), removal_reason = 'zz test' where id = '${link.id}';`);
    const answer = report(link.id, 'late').then(({ error }) => error?.message);
    await sleep(500);
    await removal.run('commit;');
    assert.equal(await answer, 'link_removed');
  } finally {
    removal.close();
  }
  assert.equal((await queued(link.id)).length, 0);
});
