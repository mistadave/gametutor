import { TestBed } from '@angular/core/testing';

import { SESSION_STORAGE_KEY, SupabaseService } from './supabase.service';

const CONFIG = { supabaseUrl: 'https://backend.test', supabasePublishableKey: 'test-key' };

function answer(body: unknown, status = 200): Promise<Response> {
  return Promise.resolve(new Response(JSON.stringify(body), { status }));
}

describe('SupabaseService', () => {
  let fetchSpy: jasmine.Spy<typeof window.fetch>;
  let service: SupabaseService;

  beforeEach(() => {
    fetchSpy = spyOn(window, 'fetch');
    service = TestBed.inject(SupabaseService);
  });

  it('creates one client for two calls', async () => {
    fetchSpy.and.callFake(() => answer(CONFIG));

    const [first, second] = await Promise.all([service.getClient(), service.getClient()]);

    expect(first).toBe(second);
    expect(await service.getClient()).toBe(first);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('takes no session from the address of the page', async () => {
    const stored = JSON.stringify({
      access_token: 'own',
      refresh_token: 'own',
      token_type: 'bearer',
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      user: { id: 'owner' },
    });
    fetchSpy.and.callFake((input) => answer(String(input).endsWith('/auth/v1/user') ? { id: 'stranger' } : CONFIG));
    const page = location.pathname + location.search;
    const foreign = '#access_token=other&refresh_token=other&expires_in=3600&token_type=bearer';
    localStorage.setItem(SESSION_STORAGE_KEY, stored);
    history.replaceState(history.state, '', page + foreign);
    try {
      const client = await service.getClient();
      const { data } = await client.auth.getSession();

      expect(data.session?.user.id).toBe('owner');
      expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBe(stored);
      await client.auth.stopAutoRefresh();
    } finally {
      history.replaceState(history.state, '', page);
      localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  });

  it('asks for config.json again after a failure', async () => {
    fetchSpy.and.returnValues(answer({}, 404), answer(CONFIG));

    await expectAsync(service.getClient()).toBeRejectedWithError(/status 404/);

    await expectAsync(service.getClient()).toBeResolved();
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('rejects a config.json without an address', async () => {
    fetchSpy.and.callFake(() => answer({ supabasePublishableKey: CONFIG.supabasePublishableKey }));

    await expectAsync(service.getClient()).toBeRejectedWithError(/needs supabaseUrl/);
  });

  it('rejects a config.json without a key', async () => {
    fetchSpy.and.callFake(() => answer({ supabaseUrl: CONFIG.supabaseUrl }));

    await expectAsync(service.getClient()).toBeRejectedWithError(/supabasePublishableKey/);
  });

  it('ends a waiting config request when the signal is aborted', async () => {
    // Answers only by giving up, as the real fetch does with an aborted signal.
    fetchSpy.and.callFake(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) =>
          init?.signal?.addEventListener('abort', () => reject(init.signal?.reason)),
        ),
    );
    const controller = new AbortController();
    const waiting = service.getClient(controller.signal);

    controller.abort();

    await expectAsync(waiting).toBeRejectedWith(jasmine.objectContaining({ name: 'AbortError' }));
  });
});
