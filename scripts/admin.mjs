// Creates the admin's link on the local stack: an invitation for a new address, or for the admin a
// new link, which also helps after a forgotten password.
//
//   npm run admin -- <email> [--promote]
//
// An account that is not an admin is left as it is, unless --promote says to make it one.
//
// The link is valid for 24 hours and once. No email is sent.
import { parseArgs } from 'node:util';

import { createClient } from '@supabase/supabase-js';

import { stackEnv } from './stack.mjs';

const PORTAL = 'http://localhost:8080';

try {
  await createAdminLink();
} catch (error) {
  console.log(`FAIL: ${error.message.split('\n')[0]}`);
  process.exitCode = 1;
}

async function createAdminLink() {
  const { values, positionals } = parseArgs({
    options: { promote: { type: 'boolean', default: false } },
    allowPositionals: true,
  });
  const [email] = positionals;
  if (positionals.length !== 1 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('usage: npm run admin -- <email address>');
  }
  const { url, secretKey } = stackEnv();
  const client = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });

  // Asked before any link is made: a link would already replace the one the person was sent.
  const { data: role, error: unknown } = await client.rpc('account_role', { p_email: email });
  if (unknown) throw new Error(unknown.message);
  if (role && role !== 'admin' && !values.promote) {
    throw new Error(`this address has an account that is not an admin, to make it one: npm run admin -- ${email} --promote`);
  }

  let type = 'invite';
  let link = await client.auth.admin.generateLink({ type, email });
  // Only for an account whose role was just read, so that no other one is promoted.
  if (link.error?.code === 'email_exists' && role) {
    type = 'recovery';
    link = await client.auth.admin.generateLink({ type, email });
  }
  if (link.error) throw link.error;

  const { data: joined, error } = await client.rpc('set_admin', { p_user: link.data.user.id });
  if (error) throw new Error(error.message);

  const path = joined ? 'new-password' : 'join';
  console.log(`Admin link for ${email}:

  ${PORTAL}/${path}#token_hash=${link.data.properties.hashed_token}&type=${type}

It is valid for 24 hours and once.
It opens the portal on port 8080. For another address (ng serve on 4200) replace its beginning.
A mistyped new address creates an admin invite: run this again with the right one, then remove the
wrong one under Members.
After a forgotten password, run the same command again.`);
}
