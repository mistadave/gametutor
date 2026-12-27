// Creates the admin's link on the local stack: an invitation, or for an account that already
// exists a new link, which also helps after a forgotten password.
//
//   npm run admin -- <email>
//
// The link is valid for 24 hours and once. No email is sent.
import { createClient } from '@supabase/supabase-js';

import { stackEnv } from './stack.mjs';

const PORTAL = 'http://localhost:8080';

try {
  await createAdminLink(process.argv[2]);
} catch (error) {
  console.log(`FAIL: ${error.message.split('\n')[0]}`);
  process.exitCode = 1;
}

async function createAdminLink(email) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email ?? '')) {
    throw new Error('usage: npm run admin -- <email address>');
  }
  const { url, secretKey } = stackEnv();
  const client = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });

  let type = 'invite';
  let link = await client.auth.admin.generateLink({ type, email });
  if (link.error?.code === 'email_exists') {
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
A mistyped address creates a new admin invite: remove it under Members and run this again.
After a forgotten password, run the same command again.`);
}
