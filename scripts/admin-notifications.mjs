// Tells the admin's Discord channel about new link reports and game proposals. It runs on a server
// only: it needs the service key of the backend and the webhook of the channel.
//
//   npm run notify:admin              sends one batch of the waiting notifications
//   npm run notify:admin -- --loop    asks again every NOTIFICATION_POLL_INTERVAL_SECONDS
//
// Settings, all from the environment: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, DISCORD_WEBHOOK_URL,
// GAMETUTOR_PORTAL_URL and, optionally, NOTIFICATION_POLL_INTERVAL_SECONDS. A message holds a fixed text
// and the address of the admin queue, nothing a member wrote. Delivery is at least once: a message that
// Discord accepted just before this process failed is sent again.
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { createClient } from '@supabase/supabase-js';

const LABELS = { link_report: 'New link report', game_proposal: 'New game proposal' };
// The most messages of one run. Each event is claimed right before it is sent, so none holds a lease or
// counts an attempt without being sent.
const BATCH = 10;
const REQUEST_TIMEOUT_MS = 10_000;
// The service key opens all data, so it goes unencrypted only to this machine.
const THIS_MACHINE = ['localhost', '127.0.0.1', 'host.docker.internal'];
// With the longest wait of an hour, a temporary problem is retried for about two days.
const MAX_ATTEMPTS = 50;
// The webhook is gone or its token is wrong: every further message would fail the same way.
const REFUSED = [401, 403, 404];

/** The settings, or an error that names the bad variables. Never their values: some are secrets. */
export function readConfig(env) {
  const address = (value) => {
    const url = URL.parse(value ?? '');
    return url && ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url : null;
  };
  const backend = address(env.SUPABASE_URL);
  const portal = address(env.GAMETUTOR_PORTAL_URL);
  const interval = Number(env.NOTIFICATION_POLL_INTERVAL_SECONDS || 30);
  const bad = Object.entries({
    SUPABASE_URL: !backend || (backend.protocol === 'http:' && !THIS_MACHINE.includes(backend.hostname)),
    SUPABASE_SERVICE_ROLE_KEY: !env.SUPABASE_SERVICE_ROLE_KEY,
    DISCORD_WEBHOOK_URL: !/^https:\/\/discord\.com\/api\/webhooks\/\d+\/[\w-]+$/.test(env.DISCORD_WEBHOOK_URL ?? ''),
    GAMETUTOR_PORTAL_URL: !portal || portal.pathname !== '/' || portal.search !== '' || portal.hash !== '',
    NOTIFICATION_POLL_INTERVAL_SECONDS: !Number.isInteger(interval) || interval < 5 || interval > 3600,
  }).flatMap(([name, wrong]) => (wrong ? [name] : []));
  if (bad.length) throw new Error(`missing or invalid: ${bad.join(', ')}`);
  return {
    supabaseUrl: env.SUPABASE_URL,
    serviceKey: env.SUPABASE_SERVICE_ROLE_KEY,
    webhookUrl: env.DISCORD_WEBHOOK_URL,
    queueUrl: new URL('/admin/queue', portal).href,
    intervalSeconds: interval,
  };
}

export function databaseClient({ supabaseUrl, serviceKey }) {
  return createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) }) },
  });
}

/** One message. The answer says what to record; `status` is safe to log, the body never is. */
async function send(kind, config, transport) {
  let response;
  try {
    response = await transport(`${config.webhookUrl}?wait=true`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: `${LABELS[kind]}. Open the admin queue: ${config.queueUrl}`,
        allowed_mentions: { parse: [] },
      }),
      redirect: 'manual',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    // The error text may hold the address, so it is not passed on.
    return { result: 'retry', status: 'no answer' };
  }
  const { status } = response;
  if (status === 429) {
    const body = await response.json().catch(() => null);
    const seconds = Number(response.headers.get('retry-after') ?? body?.retry_after);
    return { result: 'retry', status, hold: Math.min(Math.ceil(seconds > 0 ? seconds : 60), 86_400) };
  }
  await response.body?.cancel();
  if (response.ok) return { result: 'delivered', status };
  if (status === 408 || status >= 500) return { result: 'retry', status };
  return { result: 'failed', status, refused: REFUSED.includes(status) };
}

/**
 * Claims and sends up to `limit` events, one after the other. `failed` says that something needs the
 * operator or a later run, `refused` that the destination takes no messages at all, `hold` how many
 * seconds Discord wants quiet.
 */
export async function deliverBatch({ client, config, transport = fetch, signal, log = console.log, limit = BATCH }) {
  let failed = false;
  for (let count = 0; count < limit && !signal?.aborted; count++) {
    const claimed = await client.rpc('claim_admin_notifications', { p_limit: 1 });
    if (claimed.error) {
      log(`claim failed: ${claimed.error.code || 'no answer from the database'}`);
      return { failed: true };
    }
    if (!claimed.data.length) break;
    const [{ id, claim_id, kind, attempt }] = claimed.data;
    const sent = await send(kind, config, transport);
    const result = sent.result === 'retry' && attempt >= MAX_ATTEMPTS ? 'failed' : sent.result;
    const delay = result === 'retry' ? Math.max(sent.hold ?? 0, Math.min(30 * 2 ** (attempt - 1), 3600)) : null;
    const event = `${kind} ${id} attempt ${attempt}, status ${sent.status}`;

    const finished = await client.rpc('finish_admin_notification', {
      p_id: id, p_claim_id: claim_id, p_result: result, p_retry_after_seconds: delay,
    });
    if (finished.error) {
      // Going on would send messages that cannot be recorded either.
      log(`not recorded, may be sent again: ${event}: ${finished.error.code || 'no answer from the database'}`);
      return { failed: true, hold: sent.hold };
    }
    if (!finished.data) log(`lease lost, may be sent again: ${event}`);
    else if (result === 'retry') log(`retry in ${delay} s: ${event}`);
    else log(`${result}: ${event}`);

    failed ||= result === 'failed';
    if (sent.refused) return { failed: true, refused: true };
    if (sent.hold) return { failed, hold: sent.hold };
  }
  return { failed };
}

const pause = (ms, signal) =>
  sleep(ms, undefined, { signal }).catch((error) => {
    if (error.name !== 'AbortError') throw error;
  });

/**
 * Runs one batch, or with `loop` one batch after the other until the signal aborts. The answer is the
 * exit code.
 */
export async function run({
  env = process.env, loop = false, signal = new AbortController().signal,
  connect = databaseClient, transport = fetch, wait = pause, log = console.log,
} = {}) {
  let config;
  try {
    config = readConfig(env);
  } catch (error) {
    log(`not configured, nothing claimed. ${error.message}`);
    return 1;
  }
  const client = connect(config);
  if (!loop) return (await deliverBatch({ client, config, transport, signal, log })).failed ? 1 : 0;

  let refused = false;
  while (!signal.aborted) {
    let hold = 0;
    if (!refused) {
      const outcome = await deliverBatch({ client, config, transport, signal, log });
      hold = outcome.hold ?? 0;
      refused = Boolean(outcome.refused);
      if (refused) log('the webhook is refused: correct DISCORD_WEBHOOK_URL and restart, nothing more is claimed');
    }
    if (!signal.aborted) await wait(Math.max(config.intervalSeconds, hold) * 1000, signal);
  }
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const stop = new AbortController();
  // A request that is under way is finished first, each one is bounded.
  for (const name of ['SIGTERM', 'SIGINT']) process.on(name, () => stop.abort());
  const { values } = parseArgs({ options: { loop: { type: 'boolean', default: false } } });
  process.exitCode = await run({ loop: values.loop, signal: stop.signal });
}
