// Creates accounts and links to try the portal with, on the local stack only: an admin, a member, a
// suspended member, an open invite and a few example links, one of them removed by the admin.
//
//   npm run demo
//
// The password is new and random with every run and is printed here only. Running it again sets the
// new password on the same accounts and puts the member and the suspended member back as they were.
// An example link that was deleted is added again, and the removed one is removed again.
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';

import { createClient } from '@supabase/supabase-js';

import { stackEnv } from './stack.mjs';

const PORTAL = 'http://localhost:8080';

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const { password, admin, member, suspended, invite } = await createDemo();
    console.log(`Sign in at ${PORTAL}/sign-in (or http://localhost:4200/sign-in with "npm start"):

  Admin             ${admin}
  Member            ${member}
  Suspended member  ${suspended}
  Password for all  ${password}

Example links are on the pages of Elden Ring and Hollow Knight. The admin removed one of them: the
member reads why under "My links", where the suspended member finds a link too.

${invite
    ? `Open invite, valid for 24 hours and once. Open it in a private window:

  ${invite}`
    : 'The invited person has joined already. Invite somebody else under Members.'}`);
  } catch (error) {
    console.log(`FAIL: ${error.message.split('\n')[0]}`);
    process.exitCode = 1;
  }
}

/** @param prefix the start of every address and pseudonym, so that tests do not touch the demo accounts */
export async function createDemo(prefix = 'demo') {
  const { url, publishableKey, secretKey } = stackEnv();
  const connect = (key) => createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const owner = connect(secretKey);
  const password = randomBytes(9).toString('base64url');
  const address = (name) => `${prefix}-${name}@example.com`;

  /** The way every member joins: open a link, choose a password and a pseudonym. */
  async function join(name) {
    const email = address(name);
    let link = await owner.auth.admin.generateLink({ type: 'invite', email });
    if (link.error?.code === 'email_exists') link = await owner.auth.admin.generateLink({ type: 'recovery', email });
    const { user, properties } = done(link);
    const client = connect(publishableKey);
    done(await client.auth.verifyOtp({ token_hash: properties.hashed_token, type: properties.verification_type }));
    done(await client.auth.updateUser({ password }));
    // Changes nothing for an account that has joined before.
    done(await client.rpc('join_portal', { p_pseudonym: `${prefix}-${name}`, p_guidelines_version: 3 }));
    return { id: user.id, client };
  }

  /** A second run finds the address listed, or removed, and adds nothing. */
  const addLink = async (author, slug, path, title, type, language, more = {}) =>
    done(await author.client.rpc('add_link', {
      p_slug: slug,
      p_url: `https://example.com/${prefix}/${path}`,
      p_title: title,
      p_type: type,
      p_language: language,
      ...more,
    }))[0];

  const admin = await join('admin');
  done(await owner.rpc('set_admin', { p_user: admin.id }));
  const member = await join('member');
  done(await admin.client.rpc('admin_reinstate', { p_user: member.id }));

  await addLink(member, 'elden-ring', 'boss-guide', 'Boss guide for the first ten hours', 'video', 'en', {
    p_tags: ['boss', 'beginner', 'build'],
    p_description:
      'Shows every boss of the first area in the order that makes them easiest, with the attacks to watch ' +
      'for and the moment to strike back. It also covers which weapons to upgrade first, where to find the ' +
      'materials for it and what to do when a fight keeps going wrong. Spoils the names of the bosses, but ' +
      'nothing of the story after the first castle.',
  });
  await addLink(member, 'elden-ring', 'karte', 'Karte mit allen Orten der Gnade', 'tool', 'de');
  await addLink(member, 'hollow-knight', 'wiki', 'Hollow Knight wiki', 'wiki', 'en');
  const spam = await addLink(member, 'hollow-knight', 'cheap-keys', 'Cheap game keys', 'other', 'en');
  if (spam.outcome !== 'removed') {
    done(await admin.client.rpc('admin_remove_link', {
      p_id: spam.link_id,
      p_reason: 'Example of a removal: advertising, not a tutorial.',
    }));
  }

  const suspended = await join('suspended');
  // Only an active member can add a link.
  done(await admin.client.rpc('admin_reinstate', { p_user: suspended.id }));
  await addLink(suspended, 'hollow-knight', 'charmes', 'Guide des charmes', 'article', 'fr');
  done(await admin.client.rpc('admin_suspend', { p_user: suspended.id, p_reason: 'Example of a suspension.' }));

  const email = address('invited');
  const invited = done(await admin.client.rpc('admin_list_accounts')).find((account) => account.email === email);
  let invite = null;
  if (!invited?.joined_at) {
    let link = await owner.auth.admin.generateLink({ type: 'invite', email });
    // The first link was opened, but nobody joined with it.
    if (link.error?.code === 'email_exists') link = await owner.auth.admin.generateLink({ type: 'recovery', email });
    const { hashed_token, verification_type } = done(link).properties;
    invite = `${PORTAL}/join#token_hash=${hashed_token}&type=${verification_type}`;
  }
  return { password, admin: address('admin'), member: address('member'), suspended: address('suspended'), invite };
}

function done({ data, error }) {
  if (error) throw new Error(error.message);
  return data;
}
