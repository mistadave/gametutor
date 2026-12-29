// When `npm run backup` writes no file, and what it says then. A stand-in for npx answers in place
// of the Supabase CLI, so no stack is needed and dumps that the real one would not make can be tried.
//
//   node --test tests/integration/backup.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('../../scripts/backup.mjs', import.meta.url));
const TOKEN = 'ab'.repeat(28);
const DUMP = `SET session_replication_role = replica;

-- Data for Name: users; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
INSERT INTO "auth"."users" ("confirmation_token") VALUES ('${TOKEN}');

-- Data for Name: accounts; Type: TABLE DATA; Schema: private; Owner: postgres

RESET ALL;
`;
// Answers "supabase status" and "supabase db dump"; without a dump file the dump fails.
const NPX = `#!/usr/bin/env node
const fs = require('node:fs');
if (process.argv.includes('status')) console.log('API_URL="http://127.0.0.1:1"');
else if (process.env.FAKE_DUMP) fs.copyFileSync(process.env.FAKE_DUMP, process.argv[process.argv.indexOf('-f') + 1]);
else process.exit(1);
`;

const folders = [];
after(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));

/** Runs the real script in an empty folder, with the stand-in giving this dump. */
function backup(dump) {
  const workdir = mkdtempSync(join(tmpdir(), 'gametutor-backup-test-'));
  folders.push(workdir);
  mkdirSync(join(workdir, 'supabase'));
  writeFileSync(join(workdir, 'supabase/config.jsonc'), '{ "project_id": "none" }');
  writeFileSync(join(workdir, 'npx'), NPX);
  chmodSync(join(workdir, 'npx'), 0o700);
  if (dump) writeFileSync(join(workdir, 'dump.sql'), dump);

  const run = spawnSync(process.execPath, [SCRIPT, '--workdir', workdir], {
    encoding: 'utf8',
    env: { ...process.env, PATH: workdir + delimiter + process.env.PATH, FAKE_DUMP: dump ? join(workdir, 'dump.sql') : '' },
  });
  const folder = join(workdir, 'backups');
  const files = existsSync(folder) ? readdirSync(folder).map((name) => join(folder, name)) : [];
  return { status: run.status, output: run.stdout, files };
}

test('a complete dump is written without its link tokens', () => {
  const { status, output, files } = backup(DUMP);

  assert.equal(status, 0, output);
  assert.equal(files.length, 1);
  assert.ok(!readFileSync(files[0], 'utf8').includes(TOKEN), 'the token is still there');
});

for (const [name, dump, says] of [
  // As another version of the CLI might head that part: the tokens could not be emptied.
  ['whose accounts are not found', DUMP.replace('Schema: auth;', 'Schema: "auth";'), /accounts were not found/],
  ['that is cut off', DUMP.replace('RESET ALL;', ''), /the dump is incomplete/],
  ['that the command does not make', null, /"npx supabase db dump" failed/],
]) {
  test(`a dump ${name} leaves no file and says why`, () => {
    const { status, output, files } = backup(dump);

    assert.equal(status, 1);
    assert.match(output, /FAIL: no backup was written, /);
    assert.match(output, says);
    assert.deepEqual(files, []);
  });
}
