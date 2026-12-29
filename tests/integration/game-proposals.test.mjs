import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

import { cleanUp, client, joinedMember } from './helpers.mjs';
import { proposalFixture } from './proposal-fixture.mjs';

let fixture;

before(async () => {
  fixture = await proposalFixture();
});

after(() => {
  try {
    fixture?.close();
  } finally {
    cleanUp();
  }
});

async function request(caller, body) {
  const { data: { session } } = await caller.auth.getSession();
  const response = await fetch(fixture.endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  return { status: response.status, data: await response.json() };
}

test('concurrent submissions reserve one canonical ID through pending, approval and rejection', async () => {
  const member = await joinedMember();
  const admin = await joinedMember({ admin: true });
  const outsider = await joinedMember();
  const [first, second] = fixture.fixtures;
  const submit = (qid) => request(member.client, { action: 'submit', qid });
  const search = (query) => request(member.client, { action: 'search', query });
  const publicGames = () => client().from('games').select('provider_id').in('provider_id', [first.id, second.id]);

  assert.equal((await request(client(), { action: 'search', query: first.title })).status, 401);
  assert.equal((await request(member.client, { action: 'submit', qid: first.id, name: 'Invented' })).status, 400);
  assert.equal((await submit('Q1')).status, 422);

  const answers = await Promise.all([submit(first.id), submit(fixture.redirect)]);
  assert.deepEqual(answers.map(({ status }) => status).sort(), [201, 409]);
  assert.ok(answers.every(({ data }) => data.qid === first.id && data.status === 'proposed'));
  assert.equal((await search(first.title)).data.games[0].status, 'proposed');
  assert.deepEqual((await publicGames()).data, []);
  assert.equal((await submit(second.id)).status, 201);

  const pending = await admin.client.rpc('admin_pending_game_proposals');
  assert.equal(pending.error, null);
  const firstProposal = pending.data.find(({ qid }) => qid === first.id);
  const secondProposal = pending.data.find(({ qid }) => qid === second.id);
  const approve = { p_id: firstProposal.game_id, p_approve: true };
  assert.equal((await member.client.rpc('admin_review_game_proposal', approve)).error?.code, '42501');
  assert.equal((await admin.client.rpc('admin_review_game_proposal', approve)).data, 'approved');
  assert.equal((await admin.client.rpc('admin_review_game_proposal', approve)).status, 409);
  const reason = 'Outside the group catalogue';
  assert.equal((await admin.client.rpc('admin_review_game_proposal', {
    p_id: secondProposal.game_id, p_approve: false, p_reason: reason,
  })).data, 'rejected');

  assert.deepEqual((await publicGames()).data, [{ provider_id: first.id }]);
  assert.deepEqual(await submit(fixture.redirect), {
    status: 409, data: { qid: first.id, status: 'approved', submitted: false },
  });
  assert.deepEqual(await submit(second.id), {
    status: 409, data: { qid: second.id, status: 'rejected', submitted: false },
  });
  assert.equal((await search(second.title)).data.games[0].status, 'rejected');

  const history = await member.client.rpc('my_game_proposals');
  assert.equal(history.error, null);
  assert.deepEqual(history.data.map((row) => [row.name, row.status, row.rejection_reason]).sort(), [
    [first.title, 'approved', null], [second.title, 'rejected', reason],
  ]);
  assert.deepEqual((await outsider.client.rpc('my_game_proposals')).data, []);
});
