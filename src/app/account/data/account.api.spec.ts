import { TestBed } from '@angular/core/testing';
import { createClient } from '@supabase/supabase-js';

import { GUIDELINES_VERSION } from '@core/guidelines';
import { SupabaseService } from '@core/supabase.service';
import { AccountError } from './account-error';
import { AccountApi } from './account.api';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

const session = () =>
  json({
    access_token: 'access',
    refresh_token: 'refresh',
    token_type: 'bearer',
    expires_in: 3600,
    user: { id: 'user-1', email: 'kim@example.com' },
  });
const account = () => json([{ joined: false, pseudonym: null, is_admin: false, suspension_reason: null }]);
const user = () => json({ id: 'user-1', email: 'kim@example.com' });
const joinedNow = () => new Response(null, { status: 204 });
const silent = () => new Promise<Response>(() => undefined);
/** An error as the auth server answers it. The header makes auth-js read "code". */
const refused = (code: string, status: number, more: object = {}) =>
  new Response(JSON.stringify({ code, message: 'refused', ...more }), {
    status,
    headers: { 'Content-Type': 'application/json', 'X-Supabase-Api-Version': '2024-01-01' },
  });

type Answer = () => Response | Promise<Response>;

interface Backend {
  verify: Answer;
  token: Answer;
  myAccount: Answer;
  user: Answer;
  join: Answer;
  changePseudonym: Answer;
}

let clients = 0;

/** A real supabase-js client whose requests end in the answers given, so no backend is reached. */
function setup(answers: Partial<Backend> = {}) {
  const backend: Backend = {
    verify: session, token: session, myAccount: account, user, join: joinedNow, changePseudonym: joinedNow, ...answers,
  };
  const paths: Record<string, keyof Backend> = {
    '/auth/v1/verify': 'verify',
    '/auth/v1/token': 'token',
    '/auth/v1/user': 'user',
    '/rest/v1/rpc/my_account': 'myAccount',
    '/rest/v1/rpc/join_portal': 'join',
    '/rest/v1/rpc/change_pseudonym': 'changePseudonym',
  };
  const fetchSpy = jasmine
    .createSpy('fetch')
    .and.callFake(async (input: RequestInfo | URL) => backend[paths[new URL(String(input)).pathname]]());
  const client = createClient('https://backend.test', 'test-key', {
    // Its own storage key: supabase-js warns about two clients sharing one.
    auth: { persistSession: false, autoRefreshToken: false, storageKey: `account-spec-${++clients}` },
    global: { fetch: fetchSpy },
  });
  TestBed.configureTestingModule({
    providers: [{ provide: SupabaseService, useValue: { getClient: () => Promise.resolve(client) } }],
  });
  return { api: TestBed.inject(AccountApi), backend, fetchSpy };
}

function problem(name: AccountError['problem']) {
  return jasmine.objectContaining({ name: 'AccountError', problem: name });
}

/** Runs the call to its request, which gets no answer, and lets ten seconds pass. */
async function afterTenSeconds(call: () => Promise<unknown>, fetchSpy: jasmine.Spy): Promise<unknown> {
  jasmine.clock().install();
  try {
    const before = fetchSpy.calls.count();
    const outcome = call().catch((error: unknown) => error);
    for (let i = 0; i < 1000 && fetchSpy.calls.count() === before; i++) {
      await Promise.resolve();
    }
    jasmine.clock().tick(10_001);
    return await outcome;
  } finally {
    jasmine.clock().uninstall();
  }
}

describe('AccountApi', () => {
  describe('changePseudonym', () => {
    it('sends only the normalised pseudonym to the account RPC', async () => {
      const { api, fetchSpy } = setup();
      await api.changePseudonym('  E\u0301lodie  ');
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const [url, request] = fetchSpy.calls.mostRecent()?.args ?? [];
      expect(String(url)).toContain('/rest/v1/rpc/change_pseudonym');
      expect(JSON.parse(String(request?.body ?? '{}'))).toEqual({ p_pseudonym: 'Élodie' });
    });

    for (const [code, message, status, expected] of [
      ['42501', 'not_allowed', 403, 'notAllowed'],
      ['23505', 'pseudonym_taken', 409, 'nameTaken'],
      ['23514', 'profiles_pseudonym_check', 400, 'nameInvalid'],
      ['23514', 'too_many_pseudonyms', 400, 'nameLimit'],
    ] as const) {
      it(`maps a ${code} response to ${expected}`, async () => {
        const { api } = setup({ changePseudonym: () => json({ code, message }, status) });
        await expectAsync(api.changePseudonym('Alex')).toBeRejectedWith(problem(expected));
      });
    }

    it('reports a connection problem after ten seconds without an answer', async () => {
      const { api, fetchSpy } = setup({ changePseudonym: silent });
      const outcome = await afterTenSeconds(() => api.changePseudonym('Alex'), fetchSpy);
      expect(outcome).toEqual(problem('unreachable'));
    });
  });

  describe('signIn', () => {
    it('signs in with the supplied email and password', async () => {
      const { api, fetchSpy } = setup();
      await api.signIn('kim@example.com', 'fixture password');

      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const [url, request] = fetchSpy.calls.mostRecent()?.args ?? [];
      expect(String(url)).toContain('/auth/v1/token?grant_type=password');
      expect(JSON.parse(String(request?.body ?? '{}'))).toEqual(jasmine.objectContaining({
        email: 'kim@example.com', password: 'fixture password',
      }));
    });

    it('uses one problem for invalid credentials', async () => {
      const { api } = setup({ token: () => refused('invalid_credentials', 400) });
      await expectAsync(api.signIn('kim@example.com', 'fixture password')).toBeRejectedWith(problem('wrongCredentials'));
    });

    it('recognises a rate limit', async () => {
      const { api } = setup({ token: () => refused('over_request_rate_limit', 429) });
      await expectAsync(api.signIn('kim@example.com', 'fixture password')).toBeRejectedWith(problem('tooMany'));
    });

    it('reports a connection problem after ten seconds', async () => {
      const { api, fetchSpy } = setup({ token: silent });
      const outcome = await afterTenSeconds(() => api.signIn('kim@example.com', 'fixture password'), fetchSpy);
      expect(outcome).toEqual(problem('unreachable'));
    });
  });

  describe('acceptLink', () => {
    it('sends the token, then asks for the account of the new session', async () => {
      const { api, fetchSpy } = setup();

      const accepted = await api.acceptLink('the-hash', 'invite');

      expect(accepted).toEqual({ email: 'kim@example.com', joined: false });
      const [verify, myAccount] = fetchSpy.calls.allArgs();
      expect(JSON.parse(String(verify[1].body))).toEqual(
        jasmine.objectContaining({ token_hash: 'the-hash', type: 'invite' }),
      );
      expect(String(myAccount[0])).toContain('/rest/v1/rpc/my_account');
    });

    for (const [code, status] of [['otp_expired', 403], ['validation_failed', 400]] as const) {
      it(`calls the link dead for ${code}`, async () => {
        const { api, fetchSpy } = setup({ verify: () => refused(code, status) });

        await expectAsync(api.acceptLink('the-hash', 'invite')).toBeRejectedWith(problem('linkDead'));
        expect(fetchSpy).toHaveBeenCalledTimes(1);
      });
    }

    it('recognises a rate limit', async () => {
      const { api } = setup({ verify: () => refused('over_request_rate_limit', 429) });

      await expectAsync(api.acceptLink('hash', 'invite')).toBeRejectedWith(problem('tooMany'));
    });

    it('calls the server unreachable for any other refusal', async () => {
      const { api } = setup({ verify: () => refused('unexpected_failure', 500) });

      await expectAsync(api.acceptLink('the-hash', 'recovery')).toBeRejectedWith(problem('unreachable'));
    });

    it('calls the server unreachable when the account cannot be read, after one request', async () => {
      const { api, fetchSpy } = setup({ myAccount: () => json({ message: 'Service unavailable' }, 503) });

      await expectAsync(api.acceptLink('the-hash', 'invite')).toBeRejectedWith(problem('unreachable'));
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    });

    it('goes on with the session of an earlier try when the link is used by then', async () => {
      const { api, backend } = setup({ myAccount: () => json({ message: 'Service unavailable' }, 503) });
      await expectAsync(api.acceptLink('the-hash', 'invite')).toBeRejected();
      backend.verify = () => refused('otp_expired', 403);
      backend.myAccount = account;

      expect(await api.acceptLink('the-hash', 'invite')).toEqual({ email: 'kim@example.com', joined: false });
    });

    it('calls the link dead when the account of the stored session is gone', async () => {
      const { api, backend } = setup();
      await api.acceptLink('the-hash', 'invite');
      backend.verify = () => refused('otp_expired', 403);
      backend.myAccount = () => json([]);

      await expectAsync(api.acceptLink('other-hash', 'invite')).toBeRejectedWith(problem('linkDead'));
    });

    it('gives up after ten seconds', async () => {
      const { api, fetchSpy } = setup({ verify: silent });

      const outcome = await afterTenSeconds(() => api.acceptLink('the-hash', 'invite'), fetchSpy);

      expect(outcome).toEqual(problem('unreachable'));
    });
  });

  describe('setPassword', () => {
    async function signedIn(answer?: Answer) {
      const made = setup(answer ? { user: answer } : {});
      await made.api.acceptLink('the-hash', 'invite');
      made.fetchSpy.calls.reset();
      return made;
    }

    it('saves the password', async () => {
      const { api, fetchSpy } = await signedIn();

      await api.setPassword('a long password');

      expect(JSON.parse(String(fetchSpy.calls.mostRecent().args[1].body))).toEqual(
        jasmine.objectContaining({ password: 'a long password' }),
      );
    });

    it('takes a password that is already set as success', async () => {
      const { api, fetchSpy } = await signedIn(() => refused('same_password', 422));

      await expectAsync(api.setPassword('a long password')).toBeResolved();
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    const refusals: [string, number, object, AccountError['problem']][] = [
      ['weak_password', 422, { weak_password: { reasons: ['length'] } }, 'passwordShort'],
      ['weak_password', 422, { weak_password: { reasons: ['pwned'] } }, 'passwordWeak'],
      ['validation_failed', 400, {}, 'passwordLong'],
      ['user_not_found', 403, {}, 'linkDead'],
      ['session_not_found', 403, {}, 'linkDead'],
      ['refresh_token_not_found', 400, {}, 'linkDead'],
      ['over_request_rate_limit', 429, {}, 'tooMany'],
      ['unexpected_failure', 500, {}, 'unreachable'],
    ];
    for (const [code, status, more, expected] of refusals) {
      it(`calls ${code} ${expected}`, async () => {
        const { api } = await signedIn(() => refused(code, status, more));

        await expectAsync(api.setPassword('a long password')).toBeRejectedWith(problem(expected));
      });
    }

    it('calls the link dead without a session', async () => {
      const { api } = setup();

      await expectAsync(api.setPassword('a long password')).toBeRejectedWith(problem('linkDead'));
    });

    it('gives up after ten seconds', async () => {
      const { api, fetchSpy } = await signedIn(silent);

      const outcome = await afterTenSeconds(() => api.setPassword('a long password'), fetchSpy);

      expect(outcome).toEqual(problem('unreachable'));
    });
  });

  describe('joinPortal', () => {
    it('sends the composed and trimmed name with the current version of the guidelines', async () => {
      const { api, fetchSpy } = setup();

      await api.joinPortal(' Zoe\u0308 ');

      expect(JSON.parse(String(fetchSpy.calls.mostRecent().args[1].body))).toEqual({
        p_pseudonym: 'Zo\u00eb',
        p_guidelines_version: GUIDELINES_VERSION,
      });
    });

    const refusals: [string, string, number, AccountError['problem']][] = [
      ['23505', 'pseudonym_taken', 409, 'nameTaken'],
      ['23514', 'violates check constraint "profiles_pseudonym_check"', 400, 'nameInvalid'],
      ['P0001', 'account_removed', 400, 'linkDead'],
      ['XX000', 'broken', 500, 'unreachable'],
    ];
    for (const [code, message, status, expected] of refusals) {
      it(`calls ${code} ${expected}`, async () => {
        const { api } = setup({ join: () => json({ code, message }, status) });

        await expectAsync(api.joinPortal('Kim')).toBeRejectedWith(problem(expected));
      });
    }

    it('gives up after ten seconds', async () => {
      const { api, fetchSpy } = setup({ join: silent });

      const outcome = await afterTenSeconds(() => api.joinPortal('Kim'), fetchSpy);

      expect(outcome).toEqual(problem('unreachable'));
    });
  });
});
