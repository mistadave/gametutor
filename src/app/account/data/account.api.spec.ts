import { TestBed } from '@angular/core/testing';
import { createClient } from '@supabase/supabase-js';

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
const account = () => json({ joined: false, pseudonym: null, is_admin: false, suspension_reason: null });
/** An error as the auth server answers it. The header makes auth-js read "code". */
const refused = (code: string, status: number) =>
  new Response(JSON.stringify({ code, message: 'refused' }), {
    status,
    headers: { 'Content-Type': 'application/json', 'X-Supabase-Api-Version': '2024-01-01' },
  });

let clients = 0;

/** A real supabase-js client whose requests end in the answers given, so no backend is reached. */
function setup(verify: () => Response, myAccount: () => Response = account) {
  const fetchSpy = jasmine.createSpy('fetch').and.callFake(async (input: RequestInfo | URL) =>
    new URL(String(input)).pathname === '/auth/v1/verify' ? verify() : myAccount(),
  );
  const client = createClient('https://backend.test', 'test-key', {
    // Its own storage key: supabase-js warns about two clients sharing one.
    auth: { persistSession: false, autoRefreshToken: false, storageKey: `account-spec-${++clients}` },
    global: { fetch: fetchSpy },
  });
  TestBed.configureTestingModule({
    providers: [{ provide: SupabaseService, useValue: { getClient: () => Promise.resolve(client) } }],
  });
  return { api: TestBed.inject(AccountApi), fetchSpy };
}

function problem(name: AccountError['problem']) {
  return jasmine.objectContaining({ name: 'AccountError', problem: name });
}

describe('AccountApi', () => {
  it('sends the token, then asks for the account of the new session', async () => {
    const { api, fetchSpy } = setup(session);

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
      const { api, fetchSpy } = setup(() => refused(code, status));

      await expectAsync(api.acceptLink('the-hash', 'invite')).toBeRejectedWith(problem('linkDead'));
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });
  }

  it('calls the server unreachable for any other refusal', async () => {
    const { api } = setup(() => refused('unexpected_failure', 500));

    await expectAsync(api.acceptLink('the-hash', 'recovery')).toBeRejectedWith(problem('unreachable'));
  });

  it('calls the server unreachable when the account cannot be read, after one request', async () => {
    const { api, fetchSpy } = setup(session, () => json({ message: 'Service unavailable' }, 503));

    await expectAsync(api.acceptLink('the-hash', 'invite')).toBeRejectedWith(problem('unreachable'));
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});
