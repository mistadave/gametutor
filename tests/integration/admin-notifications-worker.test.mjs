// The worker that tells the admin's Discord channel. No test sends a message: the transport is a fake,
// and the webhook below does not exist. The last test needs the running local stack.
//
//   node --test tests/integration/admin-notifications-worker.test.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { databaseClient, deliverBatch, readConfig, run } from '../../scripts/admin-notifications.mjs';
import { stackEnv } from '../../scripts/stack.mjs';
import { cleanUp, joinedMember, sql } from './helpers.mjs';
import { proposalFixture } from './proposal-fixture.mjs';

const WEBHOOK = 'https://discord.com/api/webhooks/1000/fake-webhook-token';
const ENV = {
  SUPABASE_URL: 'http://127.0.0.1:1',
  SUPABASE_SERVICE_ROLE_KEY: 'fake-service-key',
  DISCORD_WEBHOOK_URL: WEBHOOK,
  GAMETUTOR_PORTAL_URL: 'https://portal.example.com',
};

const event = (id, more) => ({ id, claim_id: `claim-${id}`, kind: 'link_report', attempt: 1, ...more });
const answer = (status, headers) => new Response(status === 204 ? null : 'zz response body', { status, headers });

/**
 * A database, a Discord and a log that only remember what happened. Each of `batches` holds what is due
 * at one poll, and claims take from it until one finds it empty. `answers` answers the messages; an Error
 * in either stands for a request that got no answer.
 */
function fakes({ batches = [], answers = [], finish = () => ({ data: true, error: null }) } = {}) {
  const trace = [];
  const sent = [];
  const finished = [];
  const logs = [];
  const client = {
    async rpc(name, args) {
      if (name === 'claim_admin_notifications') {
        trace.push('claim');
        const batch = batches[0] ?? [];
        const claimed = batch instanceof Error ? batch : batch.splice(0, args.p_limit);
        if (batch instanceof Error || !claimed.length) batches.shift();
        return claimed instanceof Error ? { data: null, error: { code: '' } } : { data: claimed, error: null };
      }
      trace.push('finish');
      finished.push([args.p_id, args.p_result, args.p_retry_after_seconds]);
      assert.equal(args.p_claim_id, `claim-${args.p_id}`);
      return finish(args);
    },
  };
  const transport = async (url, options) => {
    trace.push('send');
    sent.push({ url, ...options });
    const next = (await answers.shift()) ?? answer(200);
    if (next instanceof Error) throw next;
    return next;
  };
  return { trace, sent, finished, logs, options: { env: ENV, connect: () => client, transport, log: (line) => logs.push(line) } };
}

/** A clock that does not wait: it notes the time asked for and stops the worker at the last wait. */
function fakeClock(fake, waits) {
  const stop = new AbortController();
  const asked = [];
  const wait = async (ms) => {
    fake.trace.push('wait');
    asked.push(ms);
    if (asked.length === waits) stop.abort();
  };
  return { asked, options: { loop: true, signal: stop.signal, wait } };
}

function assertNothingPrivate(logs) {
  for (const secret of ['fake-webhook-token', 'fake-service-key', 'zz response body', 'zz secret address']) {
    assert.ok(!logs.join('\n').includes(secret), `"${secret}" is in the log`);
  }
}

test('without a complete configuration nothing is claimed', async () => {
  for (const [name, value] of [
    ['SUPABASE_URL', 'http://project.supabase.co'],
    ['SUPABASE_SERVICE_ROLE_KEY', ''],
    ['DISCORD_WEBHOOK_URL', undefined],
    ['DISCORD_WEBHOOK_URL', 'https://discord.com.example.com/api/webhooks/1000/fake-webhook-token'],
    ['DISCORD_WEBHOOK_URL', 'http://discord.com/api/webhooks/1000/fake-webhook-token'],
    ['GAMETUTOR_PORTAL_URL', 'https://portal.example.com/sub/'],
    ['NOTIFICATION_POLL_INTERVAL_SECONDS', '4'],
  ]) {
    const fake = fakes();
    let connected = false;
    const code = await run({ ...fake.options, env: { ...ENV, [name]: value }, connect: () => (connected = true) });
    assert.deepEqual([code, connected], [1, false], `${name}=${value}`);
    assert.match(fake.logs.join(), new RegExp(`nothing claimed.*${name}`));
    assertNothingPrivate(fake.logs);
  }
  // The backend on this machine, as the worker in Docker reaches it.
  assert.ok(readConfig({ ...ENV, SUPABASE_URL: 'http://host.docker.internal:54321' }));
});

test('a report and a proposal are sent as fixed messages with a link to the queue', async () => {
  const fake = fakes({ batches: [[event('a'), event('b', { kind: 'game_proposal' })]] });
  assert.equal(await run(fake.options), 0);

  assert.deepEqual(fake.sent.map(({ url, method, redirect, body }) => [url, method, redirect, JSON.parse(body)]), [
    'New link report', 'New game proposal',
  ].map((label) => [`${WEBHOOK}?wait=true`, 'POST', 'manual', {
    content: `${label}. Open the admin queue: https://portal.example.com/admin/queue`,
    allowed_mentions: { parse: [] },
  }]));
  assert.ok(fake.sent.every(({ signal }) => signal instanceof AbortSignal), 'a message has no time limit');
  assert.deepEqual(fake.finished, [['a', 'delivered', null], ['b', 'delivered', null]]);
  assertNothingPrivate(fake.logs);
});

test('a temporary problem is retried later, and given up after many attempts', async () => {
  const due = [event('a'), event('b', { attempt: 3 }), event('c', { attempt: 50 }), event('d'), event('e')];
  const fake = fakes({
    batches: [due],
    answers: [answer(502), new Error('zz secret address'), answer(500), answer(429, { 'Retry-After': '90.5' })],
  });
  const clock = fakeClock(fake, 1);
  await run({ ...fake.options, ...clock.options });

  assert.deepEqual(fake.finished, [['a', 'retry', 30], ['b', 'retry', 120], ['c', 'failed', null], ['d', 'retry', 91]]);
  // After "too many requests" the rest is not sent, and nothing else before the time Discord gave.
  assert.equal(fake.sent.length, 4);
  // What is not sent is not claimed either, so it gets no lease and no attempt.
  assert.deepEqual(due.map(({ id }) => id), ['e']);
  assert.deepEqual(clock.asked, [91_000]);
  assertNothingPrivate(fake.logs);
});

test('a refused message fails for good, and a refused webhook stops all claiming', async () => {
  const fake = fakes({
    batches: [[event('a'), event('b'), event('c')], [event('d')]],
    answers: [answer(400), answer(404)],
  });
  const clock = fakeClock(fake, 2);
  await run({ ...fake.options, ...clock.options });

  assert.deepEqual(fake.finished, [['a', 'failed', null], ['b', 'failed', null]]);
  assert.deepEqual(fake.trace, ['claim', 'send', 'finish', 'claim', 'send', 'finish', 'wait', 'wait']);
  assert.match(fake.logs.join(), /correct DISCORD_WEBHOOK_URL/);
  assertNothingPrivate(fake.logs);

  const redirected = fakes({ batches: [[event('a')]], answers: [answer(302)] });
  assert.equal(await run(redirected.options), 1);
  assert.deepEqual(redirected.finished, [['a', 'failed', null]]);
});

test('a lost lease is only noted, and a database that cannot record ends the batch', async () => {
  const answers = { a: { data: false, error: null }, b: { data: null, error: { code: '' } } };
  const fake = fakes({ batches: [[event('a'), event('b'), event('c')]], finish: ({ p_id }) => answers[p_id] });
  assert.equal(await run(fake.options), 1);
  assert.equal(fake.sent.length, 2);
  assert.match(fake.logs[0], /lease lost.*link_report a/);
  assert.match(fake.logs[1], /not recorded.*link_report b/);
});

test('the loop polls again after each wait, one run at a time, also after an outage of the database', async () => {
  const fake = fakes({ batches: [[event('a')], new Error(), [event('b')]] });
  const clock = fakeClock(fake, 3);
  assert.equal(await run({ ...fake.options, ...clock.options }), 0);
  const poll = ['claim', 'send', 'finish', 'claim', 'wait'];
  assert.deepEqual(fake.trace, [...poll, 'claim', 'wait', ...poll]);
  assert.deepEqual(clock.asked, [30_000, 30_000, 30_000]);
  assert.match(fake.logs.join(), /claim failed/);
});

test('a stop while a message is under way records it, and sends and claims no more', async () => {
  let respond;
  let called;
  const sending = new Promise((done) => (called = done));
  const due = [event('a'), event('b')];
  const fake = fakes({ batches: [due] });
  const stop = new AbortController();
  const transport = () => {
    called();
    return new Promise((done) => (respond = done));
  };
  const running = run({ ...fake.options, transport, loop: true, signal: stop.signal });

  await sending;
  stop.abort();
  respond(answer(200));
  assert.equal(await running, 0);
  assert.deepEqual(fake.trace, ['claim', 'finish']);
  assert.deepEqual(fake.finished, [['a', 'delivered', null]]);
  assert.deepEqual(due.map(({ id }) => id), ['b']);
});

test('SIGTERM ends the waiting process at once', { timeout: 20_000 }, async (t) => {
  let claims = 0;
  let claimed;
  const firstClaim = new Promise((done) => (claimed = done));
  // Stands for the database and has nothing to send, so no message can leave this process.
  const database = createServer((_request, response) => {
    claims += 1;
    response.writeHead(200, { 'Content-Type': 'application/json' }).end('[]');
    claimed();
  });
  await new Promise((done) => database.listen(0, '127.0.0.1', done));
  const script = fileURLToPath(new URL('../../scripts/admin-notifications.mjs', import.meta.url));
  const worker = spawn(process.execPath, [script, '--loop'], {
    env: { ...ENV, SUPABASE_URL: `http://127.0.0.1:${database.address().port}` },
    stdio: 'inherit',
  });
  t.after(() => {
    worker.kill('SIGKILL');
    database.close();
    database.closeAllConnections();
  });

  await firstClaim;
  // The answer has to arrive before the wait of 30 seconds begins.
  await new Promise((done) => setTimeout(done, 500));
  const ended = once(worker, 'exit');
  worker.kill('SIGTERM');
  assert.deepEqual(await ended, [0, null]);
  assert.equal(claims, 1);
});

test('a new report and proposal reach the settled state in the local database', async (t) => {
  const [author, member, admin] = [await joinedMember(), await joinedMember(), await joinedMember({ admin: true })];
  const fixture = await proposalFixture();
  const items = [];
  const mine = () => `source_id in (${items.map((id) => `'${id}'`).join(',') || 'null'})`;
  t.after(() => {
    try {
      sql(`delete from private.admin_notifications where ${mine()}`);
      fixture.close();
    } finally {
      cleanUp();
    }
  });

  const hex = fixture.fixtures[0].id.toLowerCase();
  const link = await author.client.rpc('add_link', {
    p_slug: 'elden-ring', p_url: `https://example.com/${hex}/notify`, p_title: `Notify ${hex}`,
    p_type: 'article', p_language: 'en',
  });
  assert.equal(link.error, null);
  const note = `zz note ${hex}`;
  const report = await member.client.rpc('report_link', {
    p_link_id: link.data[0].link_id, p_reason: 'broken', p_note: note,
  });
  assert.equal(report.error, null);
  items.push(report.data[0].report_id);

  const [{ id: qid, title }] = fixture.fixtures;
  const { data: { session } } = await member.client.auth.getSession();
  const submitted = await fetch(fixture.endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify({ action: 'submit', qid }),
  });
  assert.equal(submitted.status, 201);
  items.push(sql(`select id from public.games where provider = 'wikidata' and provider_id = '${qid}'`));

  // First in line, so that a claim of this size takes no notification but these two.
  const first = () => sql(`update private.admin_notifications set due_at = '2000-01-01' where ${mine()}`);
  const states = () =>
    sql(`select kind, state, attempts from private.admin_notifications where ${mine()} order by kind`).split('\n');
  const { url, secretKey } = stackEnv();
  const config = readConfig({ ...ENV, SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: secretKey });
  const messages = [];
  let discordIsDown = true;
  const worker = {
    client: databaseClient(config),
    config,
    log: () => {},
    transport: async (_url, { body }) => {
      messages.push(body);
      return answer(discordIsDown && body.includes('proposal') ? 503 : 200);
    },
  };

  first();
  assert.deepEqual(await deliverBatch({ ...worker, limit: 2 }), { failed: false });
  assert.deepEqual(states(), ['game_proposal|retry|1', 'link_report|delivered|1']);
  // The failed delivery changes nothing about what the member sent.
  const reports = await admin.client.rpc('admin_open_link_reports');
  assert.ok(reports.data.some((row) => row.report_id === items[0]), 'the report is not in the queue');
  const proposals = await admin.client.rpc('admin_pending_game_proposals');
  assert.ok(proposals.data.some((row) => row.game_id === items[1]), 'the proposal is not in the queue');

  discordIsDown = false;
  first();
  assert.deepEqual(await deliverBatch({ ...worker, limit: 1 }), { failed: false });
  assert.deepEqual(states(), ['game_proposal|delivered|2', 'link_report|delivered|1']);

  assert.equal(messages.length, 3);
  for (const text of [note, title, `Notify ${hex}`, member.pseudonym]) {
    assert.ok(!messages.join().includes(text), `a message holds "${text}"`);
  }
});
