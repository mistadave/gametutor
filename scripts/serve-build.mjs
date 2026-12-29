// Serves the build in dist/gametutor on a free local port, for the checks in a real browser.
// SUPABASE_URL replaces the address in /config.json.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const BUILD = resolve(fileURLToPath(new URL('../dist/gametutor', import.meta.url)));
const TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

/** Serves the build the way a web host does: unknown paths are the app, unknown files are missing. */
export async function serveBuild() {
  const index = join(BUILD, 'index.html');
  if (!existsSync(index)) {
    throw new Error(`no build in ${BUILD}, run "npm run build" first`);
  }
  const server = createServer((request, response) => {
    const send = (status, type, body) => {
      response.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
      response.end(body);
    };
    let path;
    try {
      path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    } catch {
      return send(400, TYPES['.txt'], 'bad request');
    }
    if (path === '/config.json' && process.env.SUPABASE_URL) {
      const config = JSON.parse(readFileSync(join(BUILD, 'config.json'), 'utf8'));
      return send(200, TYPES['.json'], JSON.stringify({ ...config, supabaseUrl: process.env.SUPABASE_URL }));
    }
    const file = join(BUILD, path);
    if (file.startsWith(BUILD + sep) && existsSync(file) && statSync(file).isFile()) {
      return send(200, TYPES[extname(file)] ?? 'application/octet-stream', readFileSync(file));
    }
    if (extname(path)) {
      return send(404, TYPES['.txt'], 'not found');
    }
    return send(200, TYPES['.html'], readFileSync(index));
  });
  await new Promise((done, failed) => server.once('error', failed).listen(0, '127.0.0.1', done));
  return {
    base: `http://127.0.0.1:${server.address().port}`,
    close() {
      server.close();
      server.closeAllConnections();
    },
  };
}
