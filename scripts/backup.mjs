// Saves the games, links and accounts of the local stack to backups/<date and time>.sql.
//
//   npm run backup [-- --workdir <folder with supabase/>]
//
// The file holds email addresses, password hashes and the reasons of removed links, so only its
// owner can read it.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { stackEnv } from './stack.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
// Sessions and one-time tokens stay out: they must not come back with a restore. Neither do the waiting
// chat notifications, or a restore would send them again. Their items are saved and stay in the admin queue.
const LEFT_OUT = ['sessions', 'refresh_tokens', 'mfa_amr_claims', 'one_time_tokens', 'audit_log_entries', 'flow_state']
  .map((table) => `auth.${table}`)
  .concat('private.admin_notifications')
  .join(',');
// The token of an open invite or recovery link stands in the account's row. With it, whoever
// holds the file could use the link, so it is emptied in that part of the dump.
const ACCOUNT_ROWS = /^-- Data for Name: users; [^\n]*Schema: auth;[\s\S]*?^-- Data for Name:/m;
const LINK_TOKEN = /'(pkce_)?[0-9a-f]{56}'/g;

try {
  backUp();
} catch (error) {
  console.log(`FAIL: ${error.message.split('\n')[0]}`);
  process.exitCode = 1;
}

function backUp() {
  const { values } = parseArgs({ options: { workdir: { type: 'string', default: ROOT } } });
  const workdir = resolve(values.workdir);
  const { databaseContainer } = stackEnv(workdir);
  console.log(`Target: the local stack, database container ${databaseContainer}`);

  process.umask(0o077);
  const folder = join(workdir, 'backups');
  mkdirSync(folder, { recursive: true });
  const file = join(folder, `${new Date().toISOString().slice(0, 19).replaceAll(':', '-')}.sql`);
  const partial = `${file}.partial`;
  try {
    try {
      execFileSync(
        'npx',
        ['--no-install', 'supabase', 'db', 'dump', '--workdir', workdir, '--data-only',
          '--schema', 'auth,public,private', '-x', LEFT_OUT, '-f', partial],
        { cwd: ROOT, stdio: 'ignore' },
      );
    } catch {
      throw new Error('"npx supabase db dump" failed');
    }
    const dump = readFileSync(partial, 'utf8');
    if (!dump.trimEnd().endsWith('\nRESET ALL;')) throw new Error('the dump is incomplete');
    // Without that part nothing would be emptied, and the file would hold working links.
    if (!ACCOUNT_ROWS.test(dump)) throw new Error('the accounts were not found in the dump');
    writeFileSync(partial, dump.replace(ACCOUNT_ROWS, (rows) => rows.replace(LINK_TOKEN, "''")));
    renameSync(partial, file);
  } catch (error) {
    rmSync(partial, { force: true });
    throw new Error(`no backup was written, ${error.message}`);
  }

  console.log(`Backup written: ${file} (${Math.ceil(statSync(file).size / 1024)} KB)
It contains email addresses and password hashes, keep it private.`);
}
