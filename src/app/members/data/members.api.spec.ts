import { TestBed } from '@angular/core/testing';
import { createClient } from '@supabase/supabase-js';

import { SupabaseService } from '@core/supabase.service';
import { MembersApi, MembersError, MembersProblem } from './members.api';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

const created = { userId: 'user-1', tokenHash: 'example-token', type: 'invite', joined: false, earlier: true };

let clients = 0;

/** A real supabase-js client whose requests end in `respond`, so no backend is reached. */
function setup(respond: () => Response | Promise<Response> = () => json(created)) {
  const fetchSpy = jasmine
    .createSpy('fetch')
    .and.callFake(async (_input: RequestInfo | URL, _init?: RequestInit) => respond());
  const client = createClient('https://backend.test', 'test-key', {
    auth: { persistSession: false, autoRefreshToken: false, storageKey: `members-spec-${++clients}` },
    global: { fetch: fetchSpy },
  });
  TestBed.configureTestingModule({
    providers: [{ provide: SupabaseService, useValue: { getClient: () => Promise.resolve(client) } }],
  });
  return { api: TestBed.inject(MembersApi), fetchSpy };
}

function problem(name: MembersProblem) {
  return jasmine.objectContaining({ name: 'MembersError', problem: name });
}

function request(fetchSpy: jasmine.Spy) {
  const [input, init] = fetchSpy.calls.mostRecent().args as [RequestInfo | URL, RequestInit];
  return { path: new URL(String(input)).pathname, method: init.method, body: JSON.parse(String(init.body)) };
}

describe('MembersApi', () => {
  it('asks the function for an invite and returns the link', async () => {
    const { api, fetchSpy } = setup();

    await expectAsync(api.createInvite('kim@example.com')).toBeResolvedTo({
      tokenHash: 'example-token',
      type: 'invite',
      joined: false,
      earlier: true,
    });
    expect(request(fetchSpy)).toEqual({
      path: '/functions/v1/invite-member',
      method: 'POST',
      body: { action: 'invite', email: 'kim@example.com' },
    });
  });

  it('asks the function for a recovery link of one account', async () => {
    const { api, fetchSpy } = setup(() => json({ ...created, type: 'recovery', joined: true }));

    const link = await api.createRecovery('user-1');

    expect(link.joined).toBeTrue();
    expect(request(fetchSpy).body).toEqual({ action: 'recovery', userId: 'user-1' });
  });

  const refusals: [number, MembersProblem][] = [
    [400, 'invalidRequest'],
    [401, 'notAdmin'],
    [403, 'notAdmin'],
    [404, 'noSuchAccount'],
    [409, 'alreadyMember'],
    [500, 'unreachable'],
    [503, 'unreachable'],
  ];
  for (const [status, expected] of refusals) {
    it(`reports ${expected} for status ${status}`, async () => {
      const { api } = setup(() => json({ code: 'refused' }, status));

      await expectAsync(api.createInvite('kim@example.com')).toBeRejectedWith(problem(expected));
    });
  }

  it('reports unreachable when the request fails', async () => {
    const { api } = setup(() => Promise.reject(new TypeError('offline')));

    await expectAsync(api.createInvite('kim@example.com')).toBeRejectedWith(problem('unreachable'));
  });

  const row = {
    user_id: 'user-1',
    email: 'kim@example.com',
    pseudonym: null,
    role: 'member',
    joined_at: null,
    link_sent_at: '2026-12-28T10:00:00+00:00',
    suspended_at: null,
    suspension_reason: null,
  };

  it('reads all accounts through the admin function of the database', async () => {
    const joined = {
      ...row,
      user_id: 'user-2',
      pseudonym: 'Chief',
      role: 'admin',
      joined_at: '2026-12-20T09:00:00+00:00',
      link_sent_at: null,
      suspended_at: '2026-12-21T09:00:00+00:00',
      suspension_reason: 'Spam',
    };
    const { api, fetchSpy } = setup(() => json([row, joined]));

    await expectAsync(api.listAccounts(new AbortController().signal)).toBeResolvedTo([
      {
        userId: 'user-1',
        email: 'kim@example.com',
        pseudonym: null,
        role: 'member',
        joinedAt: null,
        linkSentAt: new Date('2026-12-28T10:00:00Z'),
        suspendedAt: null,
        suspensionReason: null,
      },
      {
        userId: 'user-2',
        email: 'kim@example.com',
        pseudonym: 'Chief',
        role: 'admin',
        joinedAt: new Date('2026-12-20T09:00:00Z'),
        linkSentAt: null,
        suspendedAt: new Date('2026-12-21T09:00:00Z'),
        suspensionReason: 'Spam',
      },
    ]);
    const [input] = fetchSpy.calls.mostRecent().args as [RequestInfo | URL];
    expect(new URL(String(input)).pathname).toBe('/rest/v1/rpc/admin_list_accounts');
  });

  it('reports why the accounts were not read', async () => {
    const refused = setup(() => json({ code: '42501', message: 'not_admin' }, 403));
    await expectAsync(refused.api.listAccounts(new AbortController().signal)).toBeRejectedWith(problem('notAdmin'));
    TestBed.resetTestingModule();

    const down = setup(() => json({ message: 'down' }, 500));
    await expectAsync(down.api.listAccounts(new AbortController().signal)).toBeRejectedWith(problem('unreachable'));
  });

  it('gives up reading the accounts after ten seconds', async () => {
    const { api, fetchSpy } = setup(() => new Promise<Response>(() => undefined));
    let outcome: unknown;
    jasmine.clock().install();
    try {
      api.listAccounts(new AbortController().signal).then(
        () => (outcome = 'answered'),
        (error: unknown) => (outcome = error),
      );
      for (let i = 0; i < 1000 && fetchSpy.calls.count() === 0; i++) await Promise.resolve();
      jasmine.clock().tick(10_001);
      for (let i = 0; i < 20; i++) await Promise.resolve();
    } finally {
      jasmine.clock().uninstall();
    }

    expect(outcome).toEqual(problem('unreachable'));
  });

  it('removes an open invite through the database', async () => {
    const { api, fetchSpy } = setup(() => new Response(null, { status: 204 }));

    await expectAsync(api.removeInvite('user-1')).toBeResolved();

    expect(request(fetchSpy)).toEqual({
      path: '/rest/v1/rpc/admin_remove_invite',
      method: 'POST',
      body: { p_user: 'user-1' },
    });
  });

  it('reports an invite whose person has already joined', async () => {
    const { api } = setup(() => json({ code: '23514', message: 'already_joined' }, 400));

    await expectAsync(api.removeInvite('user-1')).toBeRejectedWith(problem('alreadyJoined'));
  });

  it('suspends with the reason and reinstates through the database', async () => {
    const { api, fetchSpy } = setup(() => new Response(null, { status: 204 }));

    await expectAsync(api.suspend('user-1', 'Spam')).toBeResolved();
    expect(request(fetchSpy)).toEqual({
      path: '/rest/v1/rpc/admin_suspend',
      method: 'POST',
      body: { p_user: 'user-1', p_reason: 'Spam' },
    });

    await expectAsync(api.reinstate('user-1')).toBeResolved();
    expect(request(fetchSpy)).toEqual({ path: '/rest/v1/rpc/admin_reinstate', method: 'POST', body: { p_user: 'user-1' } });
  });

  it('reports an account that is no member', async () => {
    const { api } = setup(() => json({ code: 'P0001', message: 'no_such_member' }, 400));

    await expectAsync(api.suspend('user-1', 'Spam')).toBeRejectedWith(problem('noSuchMember'));
  });

  it('gives up after ten seconds', async () => {
    const { api, fetchSpy } = setup(() => new Promise<Response>(() => undefined));
    let outcome: unknown;
    jasmine.clock().install();
    try {
      api.createInvite('kim@example.com').then(
        () => (outcome = 'answered'),
        (error: unknown) => (outcome = error),
      );
      for (let i = 0; i < 1000 && fetchSpy.calls.count() === 0; i++) await Promise.resolve();
      jasmine.clock().tick(9_999);
      for (let i = 0; i < 20; i++) await Promise.resolve();
      expect(outcome).toBeUndefined();

      jasmine.clock().tick(2);
      for (let i = 0; i < 20; i++) await Promise.resolve();
    } finally {
      jasmine.clock().uninstall();
    }

    expect(outcome).toBeInstanceOf(MembersError);
    expect(outcome).toEqual(problem('unreachable'));
  });
});
