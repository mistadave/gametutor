// Replaces the games, links and accounts of the local stack with those of a backup file.
//
//   npm run restore -- <file> [--workdir <folder with supabase/>]
//
// It asks for the word "restore" before anything changes.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { stackEnv } from './stack.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
// Empties every table of the portal and every account, with what hangs on it, the waiting chat
// notifications too. In replica mode, here and in the dump, no trigger runs, so none is queued anew.
const CLEAR = `set session_replication_role = replica;
do $$
declare t text;
begin
  select string_agg(format('%I.%I', schemaname, tablename), ', ') into t
  from pg_tables where schemaname in ('public', 'private');
  execute 'truncate table ' || t || ', auth.users cascade';
end $$;
`;
// pg_dump writes these headings even for a table without rows.
const EXPECTED = [['users', 'auth'], ['games', 'public'], ['accounts', 'private']].map(
  ([name, schema]) => `\n-- Data for Name: ${name}; Type: TABLE DATA; Schema: ${schema};`,
);

try {
  await restore();
} catch (error) {
  console.log(`FAIL: ${error.message.split('\n')[0]}`);
  process.exitCode = 1;
}

async function restore() {
  const { values, positionals } = parseArgs({
    options: { workdir: { type: 'string', default: ROOT } },
    allowPositionals: true,
  });
  if (positionals.length !== 1) throw new Error('usage: npm run restore -- <backup file>');
  const backup = readBackup(positionals[0]);

  const { databaseContainer } = stackEnv(resolve(values.workdir));
  const psql = (args, input) =>
    execFileSync(
      'docker',
      ['exec', '-i', databaseContainer, 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', ...args],
      { input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 },
    );
  // A backup of an earlier version has no links, so without the table only the count at the end would fail,
  // after everything is replaced.
  if (psql(['-Atc', "select to_regclass('private.links') is null"]).trim() === 't') {
    throw new Error('the database lacks tables of this version, apply the migrations first (npx supabase db push). Nothing was changed.');
  }
  console.log(`Target: the local stack, database container ${databaseContainer}
All games, links and accounts of this project are replaced, everybody signs in again and open invite
and recovery links stop working.
Type "restore" to go on:`);
  if ((await readLine()) !== 'restore') throw new Error('not confirmed, nothing was changed');

  try {
    psql(['-q', '--single-transaction', '-f', '-'], CLEAR + backup);
  } catch (error) {
    // Only the ERROR line: the lines after it can quote rows of the file.
    const reason = /ERROR:.*/.exec(error.stderr ?? '')?.[0] ?? 'psql could not be run';
    throw new Error(`the database refused the file, nothing was changed. ${reason}`);
  }

  const [accounts, games, links] = psql(['-Atc', `select count(*) from auth.users
    union all select count(*) from public.games
    union all select count(*) from private.links`])
    .trim()
    .split('\n');
  console.log(`Restored. The portal now has ${accounts} accounts, ${games} games and ${links} links.`);
}

/** The content of a complete dump of ours. A cut-off file must be noticed here: the database would take it. */
function readBackup(file) {
  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch {
    throw new Error(`${file} cannot be read`);
  }
  const complete =
    text.startsWith('SET session_replication_role = replica;\n') &&
    text.trimEnd().endsWith('\nRESET ALL;') &&
    EXPECTED.every((heading) => text.includes(heading));
  if (!complete) throw new Error(`${file} is not a backup of this portal, or it is cut off. Nothing was changed.`);
  return text;
}

/** One line from stdin, or nothing if there is no input. */
async function readLine() {
  for await (const line of createInterface({ input: process.stdin })) return line.trim();
  return '';
}
