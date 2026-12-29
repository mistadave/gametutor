// Addresses and keys of the local Supabase stack, read at run time and never written anywhere.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** @param workdir the folder with supabase/, by default this repository */
export function stackEnv(workdir = ROOT) {
  let status;
  try {
    status = execFileSync('npx', ['--no-install', 'supabase', 'status', '--workdir', workdir, '-o', 'env'], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch {
    throw new Error('the local stack does not answer, start it with "npx supabase start"');
  }
  const values = Object.fromEntries([...status.matchAll(/^(\w+)="(.*)"$/gm)].map(([, name, value]) => [name, value]));
  const config = readFileSync(join(workdir, 'supabase/config.jsonc'), 'utf8');
  return {
    url: values.API_URL,
    publishableKey: values.PUBLISHABLE_KEY,
    secretKey: values.SECRET_KEY,
    databaseContainer: `supabase_db_${/"project_id":\s*"([^"]+)"/.exec(config)[1]}`,
  };
}
