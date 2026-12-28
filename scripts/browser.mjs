// Drives headless Chrome over its DevTools protocol, for the browser tests. No package needed.
// CHROME_BIN names the browser.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const LIMIT_MS = 15_000;

export async function openBrowser(base, existingProfile) {
  const chrome = process.env.CHROME_BIN;
  if (!chrome || !existsSync(chrome)) {
    throw new Error('CHROME_BIN must point to a Chrome or Chromium binary');
  }
  const profile = existingProfile ?? mkdtempSync(join(tmpdir(), 'browser-'));
  // Its own process group, so that close() also ends the helper processes of this Chrome.
  const child = spawn(
    chrome,
    ['--headless', '--no-sandbox', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'],
    { detached: true, stdio: ['ignore', 'ignore', 'pipe'] },
  );
  const exited = once(child, 'exit');
  let socket;

  async function close() {
    if (child.pid && child.exitCode === null && child.signalCode === null) {
      if (socket?.readyState === WebSocket.OPEN) {
        // Let Chrome finish writing the profile before a caller opens it again.
        socket.send(JSON.stringify({ id: 0, method: 'Browser.close' }));
        await Promise.race([exited, sleep(3_000, undefined, { ref: false })]);
      }
      if (child.exitCode === null && child.signalCode === null) {
        process.kill(-child.pid, 'SIGKILL');
        await exited;
      }
    }
    socket?.close();
    if (existingProfile === undefined) rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  }

  const waiting = new Map();
  let sent = 0;
  function send(method, params) {
    const id = ++sent;
    socket.send(JSON.stringify({ id, method, params }));
    return new Promise((done, failed) => waiting.set(id, { done, failed }));
  }

  /** The value of a JavaScript expression in the page; a promise is awaited. */
  async function js(expression) {
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (exceptionDetails) {
      throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    }
    return result.value;
  }

  /** Repeats until the expression is true. An error names `what`, never the address. */
  async function until(expression, what) {
    const end = Date.now() + LIMIT_MS;
    // The page may be between two documents: then the next round asks again.
    while (!(await js(expression).catch(() => false))) {
      if (Date.now() > end) throw new Error(`${what} did not appear`);
      await sleep(100);
    }
  }

  try {
    const port = await debuggingPort(child);
    socket = new WebSocket((await pageTarget(port)).webSocketDebuggerUrl);
    await once(socket, 'open');
  } catch (error) {
    await close();
    throw error;
  }
  socket.addEventListener('message', ({ data }) => {
    const { id, result, error } = JSON.parse(data);
    const call = waiting.get(id);
    if (!call) return;
    waiting.delete(id);
    if (error) call.failed(new Error(error.message));
    else call.done(result);
  });
  // Headless Chrome lets only the page in front write to the clipboard.
  await send('Page.bringToFront');

  return {
    js,
    close,
    open: (path) => send('Page.navigate', { url: new URL(path, base).href }),
    waitForText: (text) => until(`document.body.innerText.includes(${JSON.stringify(text)})`, `"${text}"`),
    /** Types into the field with this label, as soon as there is one. */
    type: async (label, text) => {
      await until(
        `(() => {
          const found = [...document.querySelectorAll('label')]
            .find((element) => element.innerText.trim() === ${JSON.stringify(label)});
          found?.control.focus();
          return !!found;
        })()`,
        `the field "${label}"`,
      );
      await send('Input.insertText', { text });
    },
    /** Clicks the button, link or label with this text, as soon as there is one. */
    click: (name) =>
      until(
        `(() => {
          const found = [...document.querySelectorAll('button, a, label')]
            .find((element) => element.innerText.trim() === ${JSON.stringify(name)});
          found?.click();
          return !!found;
        })()`,
        `the button "${name}"`,
      ),
  };
}

/** The port can answer before the first page is listed. */
async function pageTarget(port) {
  const end = Date.now() + LIMIT_MS;
  for (;;) {
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const page = targets.find((target) => target.type === 'page');
    if (page) return page;
    if (Date.now() > end) throw new Error('Chrome opened no page');
    await sleep(100);
  }
}

/** Chrome writes the address of its debugging port to stderr. */
function debuggingPort(child) {
  return new Promise((done, failed) => {
    let output = '';
    const timer = setTimeout(() => failed(new Error('Chrome did not open its debugging port')), LIMIT_MS);
    child.stderr.on('data', (chunk) => {
      output += chunk;
      const port = /DevTools listening on ws:\/\/[^/]+:(\d+)\//.exec(output)?.[1];
      if (port) {
        clearTimeout(timer);
        done(port);
      }
    });
    child.once('error', failed);
    child.once('exit', () => {
      clearTimeout(timer);
      failed(new Error('Chrome ended at once'));
    });
  });
}
