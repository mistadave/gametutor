// End-to-end check: opens a page of the app in headless Chrome.
//
//   node scripts/render.mjs <path or full address> <expected text>
//
// Exit code 0 only if the text appears and the page loaded nothing from a foreign host.
// A path is served from the build in dist/gametutor; a full address is opened as it is.
// CHROME_BIN names the browser. SUPABASE_URL (paths only) replaces the address in
// /config.json, so that failures can be tested without stopping the backend.

import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { serveBuild } from './serve-build.mjs';

const LIMIT_MS = 30_000;
const [target, expected] = process.argv.slice(2);

try {
  const report = await check();
  console.log(`PASS ${target}: ${report}`);
} catch (error) {
  console.log(`FAIL ${target ?? ''}: ${error.message}`);
  process.exitCode = 1;
}

async function check() {
  if (!target || !expected || !/^(\/|https?:\/\/)/.test(target)) {
    throw new Error('usage: node scripts/render.mjs <path or full address> <expected text>');
  }
  const chrome = process.env.CHROME_BIN;
  if (!chrome || !existsSync(chrome)) {
    throw new Error('CHROME_BIN must point to a Chrome or Chromium binary');
  }

  const remote = !target.startsWith('/');
  const server = remote ? undefined : await serveBuild();
  const temp = mkdtempSync(join(tmpdir(), 'render-'));
  try {
    const page = new URL(target, server?.base);
    const allowed = [page.host, await backendHost(page)];
    const netLog = join(temp, 'net-log.json');
    const dom = await dumpDom(chrome, page.href, netLog);
    const requests = pageRequests(netLog, page.origin);

    const foreign = requests.filter((url) => !allowed.includes(url.host));
    if (foreign.length > 0) {
      throw new Error(`the page loaded from a foreign host: ${foreign.map((url) => url.href).join(', ')}`);
    }
    if (!visibleText(dom).includes(collapse(expected))) {
      throw new Error(`"${expected}" is not in the page`);
    }
    return `found "${expected}", ${requests.length} requests from the page, none to a foreign host`;
  } finally {
    server?.close();
    rmSync(temp, { recursive: true, force: true });
  }
}

/** The host of the backend, as the app itself learns it. */
async function backendHost(page) {
  const address = new URL('/config.json', page);
  try {
    const response = await fetch(address, { signal: AbortSignal.timeout(10_000) });
    return new URL((await response.json()).supabaseUrl).host;
  } catch (error) {
    throw new Error(`cannot read supabaseUrl from ${address.href}: ${error.message}`);
  }
}

/** Loads the page and returns its DOM. No user data folder: Chrome then hangs with virtual time. */
function dumpDom(chrome, address, netLog) {
  const args = [
    '--headless',
    '--no-sandbox',
    '--virtual-time-budget=12000',
    `--log-net-log=${netLog}`,
    '--dump-dom',
    address,
  ];
  return new Promise((done, failed) => {
    // Its own process group, so that the limit also ends the helper processes of this Chrome.
    const child = spawn(chrome, args, { detached: true, stdio: ['ignore', 'pipe', 'ignore'] });
    const chunks = [];
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      process.kill(-child.pid, 'SIGKILL');
    }, LIMIT_MS);
    child.stdout.on('data', (chunk) => chunks.push(chunk));
    child.on('error', (error) => {
      clearTimeout(timer);
      failed(new Error(`Chrome could not be started: ${error.message}`));
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (timedOut) return failed(new Error(`Chrome did not finish within ${LIMIT_MS / 1000} seconds`));
      if (code !== 0) return failed(new Error(`Chrome ended with exit code ${code}`));
      done(Buffer.concat(chunks).toString('utf8'));
    });
  });
}

/**
 * The network requests the page itself started, read from Chrome's network log.
 * Chrome's own background requests have another initiator and are left out.
 */
function pageRequests(netLog, origin) {
  let events;
  try {
    events = JSON.parse(readFileSync(netLog, 'utf8')).events;
  } catch (error) {
    throw new Error(`cannot read the network log: ${error.message}`);
  }
  const requests = events
    .filter((event) => event.params?.initiator === origin && event.params.url)
    .map((event) => new URL(event.params.url))
    .filter((url) => /^(https?|wss?):$/.test(url.protocol));
  // The app always loads its scripts, so an empty list means the log was not understood.
  if (requests.length === 0) {
    throw new Error('the network log shows no request started by the page');
  }
  return [...new Map(requests.map((url) => [url.href, url])).values()];
}

function visibleText(dom) {
  const body = dom.slice(Math.max(dom.indexOf('<body'), 0));
  return collapse(
    body
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&'),
  );
}

function collapse(text) {
  return text.replace(/\s+/g, ' ').trim();
}
