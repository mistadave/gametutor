// Test people and cleanup for tests against the running local stack.
import { execFileSync, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { createInterface } from 'node:readline';

import { createClient } from '@supabase/supabase-js';

import { stackEnv } from '../../scripts/stack.mjs';

const { url, publishableKey, secretKey, databaseContainer } = stackEnv();
const people = [];

// The session stays in memory, so every client is its own browser.
const connect = (key) => createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const owner = connect(secretKey);

/** What a stranger or a signed-out browser has: a client with the public key. */
export const client = () => connect(publishableKey);

/** A new person with random names. cleanUp() deletes what was made under them. */
export function newPerson() {
  const name = `t${randomBytes(6).toString('hex')}`;
  const person = { email: `${name}@example.com`, pseudonym: name, password: randomBytes(12).toString('hex') };
  people.push(person);
  return person;
}

async function createLink(type, email) {
  const { data, error } = await owner.auth.admin.generateLink({ type, email });
  if (error) throw error;
  return { userId: data.user.id, tokenHash: data.properties.hashed_token, type };
}

/** The link of a new invitation. Never print what this and createRecovery return. */
export const createInvite = (email) => createLink('invite', email);

/** A new link for an account that exists already. */
export const createRecovery = (email) => createLink('recovery', email);

/** A person who has used the invite, set a password and joined. Their client is signed in. */
export async function joinedMember({ admin = false } = {}) {
  const person = newPerson();
  const { userId, tokenHash, type } = await createInvite(person.email);
  const own = client();
  const steps = [
    () => own.auth.verifyOtp({ token_hash: tokenHash, type }),
    () => own.auth.updateUser({ password: person.password }),
    () => own.rpc('join_portal', { p_pseudonym: person.pseudonym, p_guidelines_version: 3 }),
    ...(admin ? [() => owner.rpc('set_admin', { p_user: userId })] : []),
  ];
  for (const step of steps) {
    const { error } = await step();
    if (error) throw error;
  }
  return { ...person, userId, client: own };
}

/** Runs SQL as the database owner and returns the rows as text. */
export function sql(text) {
  return execFileSync(
    'docker',
    ['exec', '-i', databaseContainer, 'psql', '-U', 'postgres', '-d', 'postgres', '-At', '-v', 'ON_ERROR_STOP=1'],
    { input: text, encoding: 'utf8' },
  ).trim();
}

/** A psql that stays open, so that a transaction can hold its locks while the test goes on. */
export function openSql() {
  const psql = spawn(
    'docker',
    ['exec', '-i', databaseContainer, 'psql', '-U', 'postgres', '-d', 'postgres', '-qAt', '-v', 'ON_ERROR_STOP=1'],
    { stdio: ['pipe', 'pipe', 'inherit'] },
  );
  const lines = createInterface({ input: psql.stdout })[Symbol.asyncIterator]();
  return {
    /** Runs statements and returns their rows. */
    async run(text) {
      psql.stdin.write(`${text}\n\\echo done\n`);
      const rows = [];
      for (let line = await lines.next(); line.value !== 'done'; line = await lines.next()) {
        if (line.done) throw new Error('psql has ended, see its message above');
        rows.push(line.value);
      }
      return rows;
    },
    /** A transaction that was not committed is rolled back. */
    close: () => psql.stdin.end(),
  };
}

/** Deletes the links, notifications, pseudonym claims and accounts of the people of this file, and no others. */
export function cleanUp() {
  for (const { email } of people) {
    // First the notifications of their reports: nothing deletes them with the report, and a worker would
    // send them later. Then the links: deleting the account only empties their author, and the rows would
    // stay. Then the claims: deleting the account only empties their owner.
    sql(`delete from private.admin_notifications where kind = 'link_report' and source_id in (
           select r.id from private.link_reports r
           join private.links l on l.id = r.link_id
           join auth.users u on u.id in (l.author_id, r.reporter_id)
           where u.email = '${email}');
         delete from private.links where author_id in (select id from auth.users where email = '${email}');
         delete from private.pseudonym_claims where user_id in (select id from auth.users where email = '${email}');
         delete from auth.users where email = '${email}';`);
  }
}
