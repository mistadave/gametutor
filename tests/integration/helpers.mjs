// Test people and cleanup for tests against the running local stack.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';

import { stackEnv } from '../../scripts/stack.mjs';

const { databaseContainer } = stackEnv();
const people = [];

/** A new person with random names. cleanUp() deletes what was made under them. */
export function newPerson() {
  const name = `t${randomBytes(6).toString('hex')}`;
  const person = { email: `${name}@example.com`, pseudonym: name, password: randomBytes(12).toString('hex') };
  people.push(person);
  return person;
}

/** Runs SQL as the database owner and returns the rows as text. */
export function sql(text) {
  return execFileSync(
    'docker',
    ['exec', '-i', databaseContainer, 'psql', '-U', 'postgres', '-d', 'postgres', '-At', '-v', 'ON_ERROR_STOP=1'],
    { input: text, encoding: 'utf8' },
  ).trim();
}

/** Deletes the accounts and pseudonym claims of the people of this file, and no others. */
export function cleanUp() {
  for (const { email } of people) {
    // The claims first: deleting the account only empties their owner.
    sql(`delete from private.pseudonym_claims where user_id in (select id from auth.users where email = '${email}');
         delete from auth.users where email = '${email}';`);
  }
}
