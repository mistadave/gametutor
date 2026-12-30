// Reports of tutorial links over HTTP, against the running local stack: a member reports, the admin reads
// and decides.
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

const resolve = (id, action, reason, who = admin) =>
  who.client.rpc('admin_resolve_link_report', { p_report_id: id, p_action: action, p_reason: reason });

/** The ids of an open report of the member and one of the admin, on the same link. */
async function reportedTwice(linkId) {
  const answers = [];
  for (const person of [member, admin]) {
    const { data, error } = await person.client.rpc('report_link', { p_link_id: linkId, p_reason: 'spam' });
    assert.equal(error, null);
    answers.push(data[0].report_id);
  }
  return answers;
}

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

test('of two decisions at once one counts, and the link of a dismissed report stays public', async () => {
  const link = await addLink();
  const [first, second] = await reportedTwice(link.id);

  assert.equal((await resolve(first, 'dismiss', undefined, member)).error?.code, '42501');
  const answers = await Promise.all([resolve(first, 'dismiss'), resolve(first, 'dismiss')]);
  assert.deepEqual(answers.map(({ data }) => data).sort(), ['already_handled', 'dismissed']);
  assert.deepEqual((await queued(link.id)).map((row) => row.report_id), [second]);
  const { data } = await client().rpc('game_links', { p_slug: 'elden-ring' });
  assert.ok(data.some((entry) => entry.id === link.id), 'the link is no longer public');
});

test('a removal settles all reports of the link, and the author keeps the reason', async () => {
  const link = await addLink();
  const [first, second] = await reportedTwice(link.id);

  assert.equal((await resolve(first, 'remove', ' ')).error?.message, 'invalid_reason');
  assert.equal((await queued(link.id)).length, 2);
  assert.equal((await resolve(first, 'remove', 'zz advertising')).data, 'removed');
  assert.equal((await queued(link.id)).length, 0);
  assert.equal((await resolve(second, 'dismiss')).data, 'already_handled');

  const own = async () => (await author.client.rpc('my_links')).data.find((entry) => entry.id === link.id);
  assert.equal((await own()).removal_reason, 'zz advertising');
  assert.equal((await admin.client.rpc('admin_restore_link', { p_id: link.id })).error, null);
  assert.equal((await own()).removed_at, null);
  assert.equal((await queued(link.id)).length, 0);
});

test('a removal waits for a report that is under way, and settles it too', async () => {
  const link = await addLink();
  const reporting = openSql();
  try {
    await reporting.run(`begin;
      set local role authenticated;
      set local request.jwt.claims = '{"sub":"${member.userId}","role":"authenticated"}';
      select outcome from public.report_link('${link.id}', 'broken');`);
    let answered = false;
    const removal = admin.client.rpc('admin_remove_link', { p_id: link.id, p_reason: 'zz test' })
      .then((answer) => ((answered = true), answer));
    await sleep(500);
    assert.equal(answered, false, 'the removal did not wait');
    await reporting.run('commit;');
    assert.equal((await removal).error, null);
  } finally {
    reporting.close();
  }
  assert.equal((await queued(link.id)).length, 0);
});
