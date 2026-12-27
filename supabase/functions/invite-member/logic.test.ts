import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseLinkRequest } from './logic.ts';

test('trims and lowercases an invite email address', () => {
  assert.deepEqual(parseLinkRequest({ action: 'invite', email: '  New.Member@Example.COM  ' }), {
    action: 'invite', email: 'new.member@example.com',
  });
});

test('accepts 254 characters and rejects 255', () => {
  const email = `${'a'.repeat(242)}@example.com`;
  assert.ok(parseLinkRequest({ action: 'invite', email }));
  assert.equal(parseLinkRequest({ action: 'invite', email: `a${email}` }), null);
});

test('recognises a recovery request and makes its UUID case-insensitive', () => {
  assert.deepEqual(parseLinkRequest({ action: 'recovery', userId: 'AAAAAAAA-BBBB-4CCC-8DDD-EEEEEEEEEEEE' }), {
    action: 'recovery', userId: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
  });
});

test('rejects invalid bodies, actions, addresses and identifiers', () => {
  const invalid = [
    null, undefined, [], true, 'invite', {}, { action: 'remove' },
    { action: 'invite' }, { action: 'invite', email: 6 },
    { action: 'invite', email: 'no-at.example.com' },
    { action: 'invite', email: 'has space@example.com' },
    { action: 'invite', email: 'missing@domain' },
    { action: 'recovery' }, { action: 'recovery', userId: 7 },
    { action: 'recovery', userId: 'not-a-uuid' },
  ];
  for (const input of invalid) assert.equal(parseLinkRequest(input), null);
});
