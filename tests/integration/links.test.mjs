// What strangers can and cannot do, against the running local stack: links are the only way in, they
// work once and for a day, and nothing a visitor can call breaks them.
//
//   node --test tests/integration/links.test.mjs
//
// No check here may print a link, token or session: a failed assertion shows its values.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';

import { cleanUp, client, createInvite, createRecovery, joinedMember, newPerson, sql } from './helpers.mjs';

after(cleanUp);

/** Opens a link in a new browser. */
async function open({ tokenHash, type }) {
  const visitor = client();
  const { data, error } = await visitor.auth.verifyOtp({ token_hash: tokenHash, type });
  return { visitor, signedIn: Boolean(data.session), code: error?.code };
}

const signIn = async (email, password) => (await client().auth.signInWithPassword({ email, password })).error;

// The two kinds of link, each with the column its day is counted from.
const KINDS = [
  { a: 'an invite', column: 'confirmation_sent_at', make: async () => {
    const { email } = newPerson();
    return { email, link: await createInvite(email) };
  } },
  { a: 'a recovery', column: 'recovery_sent_at', make: async () => {
    const { email } = await joinedMember();
    return { email, link: await createRecovery(email) };
  } },
];

test('nobody gets an account without an invite', async () => {
  const { email, password } = newPerson();
  const accounts = () => sql('select count(*) from auth.users');
  const before = accounts();
  const stranger = client().auth;

  assert.equal((await stranger.signUp({ email, password })).error?.code, 'signup_disabled');
  assert.ok((await stranger.signInWithOtp({ email })).error, 'a one-time code created an account');
  assert.ok((await stranger.signInAnonymously()).error, 'anonymous sign-in worked');
  assert.equal((await stranger.admin.generateLink({ type: 'invite', email })).error?.code, 'not_admin');

  assert.equal(accounts(), before);
});

for (const { a, make } of KINDS) {
  test(`a stranger who knows the address cannot break ${a} link`, async () => {
    const { email, link } = await make();
    // Right after a link is made the rate limit answers first, and the hook would not be tested.
    await sleep(1200);
    const stranger = client().auth;

    const answers = [
      await stranger.resetPasswordForEmail(email),
      await stranger.signInWithOtp({ email, options: { shouldCreateUser: false } }),
      await stranger.resend({ type: 'signup', email }),
    ];

    assert.ok(
      answers.some(({ error }) => error?.message === 'This portal sends no email'),
      'no call reached the send email hook',
    );
    assert.ok((await open(link)).signedIn, 'the link no longer works');
  });
}

for (const { a, column, make } of KINDS) {
  test(`${a} link works once`, async () => {
    const { link } = await make();

    assert.ok((await open(link)).signedIn);
    assert.equal((await open(link)).code, 'otp_expired');
  });

  for (const [age, works] of [['23 hours 59 minutes', true], ['24 hours 1 minute', false]]) {
    test(`${a} link ${works ? 'still works' : 'no longer works'} after ${age}`, async () => {
      const { email, link } = await make();
      sql(`update auth.users set ${column} = now() - interval '${age}' where email = '${email}'`);

      const { signedIn, code } = await open(link);

      assert.equal(signedIn, works);
      assert.equal(code, works ? undefined : 'otp_expired');
    });
  }
}

for (const suspended of [false, true]) {
  const who = suspended ? 'a suspended member' : 'a member';
  test(`${who} sets a new password through a recovery link`, async () => {
    const member = await joinedMember();
    if (suspended) {
      sql(`update private.accounts set suspended_at = now(), suspension_reason = 'test'
           where user_id = '${member.userId}'`);
    }
    assert.ok(!(await member.client.auth.refreshSession()).error, 'the earlier session was never refreshable');
    const password = randomBytes(12).toString('hex');

    const { visitor } = await open(await createRecovery(member.email));
    assert.equal((await visitor.auth.updateUser({ password })).error, null);

    assert.equal((await signIn(member.email, member.password))?.code, 'invalid_credentials');
    assert.ok(!(await signIn(member.email, password)), 'the new password is refused');
    assert.ok((await member.client.auth.refreshSession()).error, 'a session opened before still refreshes');
    const { data } = await visitor.rpc('my_account');
    assert.equal(data[0].suspension_reason, suspended ? 'test' : null);
  });
}

test('a failed sign-in does not say whether the address has an account', async () => {
  const { email } = await joinedMember();
  const invited = newPerson();
  await createInvite(invited.email);

  const answers = [];
  for (const address of [email, newPerson().email, invited.email]) {
    const error = await signIn(address, 'a wrong password');
    answers.push([error?.status, error?.code, error?.message]);
  }

  assert.equal(answers[0][1], 'invalid_credentials');
  assert.deepEqual(answers, [answers[0], answers[0], answers[0]]);
});

test('email address and phone number of an account cannot be changed', async () => {
  const member = await joinedMember();
  const row = () => sql(`select email, phone, email_change, phone_change from auth.users
                         where id = '${member.userId}'`);
  const before = row();

  // Through newPerson, so that cleanUp also finds the account if the change ever worked.
  assert.ok((await member.client.auth.updateUser({ email: newPerson().email })).error, 'the address changed');
  assert.ok((await member.client.auth.updateUser({ phone: '+15555550100' })).error, 'a phone number was set');

  assert.equal(row(), before);
});

test('of two look-alike pseudonyms taken at the same moment one is refused', async () => {
  const people = [newPerson(), newPerson()];
  const [name] = people.map((person) => person.pseudonym);
  const visitors = [];
  for (const { email } of people) {
    visitors.push((await open(await createInvite(email))).visitor);
  }

  const answers = await Promise.all(
    [`${name}-lo`, `${name.toUpperCase()}_10`].map((pseudonym, i) =>
      visitors[i].rpc('join_portal', { p_pseudonym: pseudonym, p_guidelines_version: 2 }),
    ),
  );

  assert.deepEqual(answers.map(({ error }) => error?.code ?? 'joined').sort(), ['23505', 'joined']);
});
