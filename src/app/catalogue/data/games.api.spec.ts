import { TestBed } from '@angular/core/testing';
import { createClient } from '@supabase/supabase-js';

import { SESSION_STORAGE_KEY, SupabaseService } from '@core/supabase.service';
import { GamesApi, GAMES_TIMEOUT_MS } from './games.api';

/** A row as the Data API answers it. */
function row(slug: string, name: string) {
  return {
    id: `${slug}-id`,
    slug,
    name,
    main_genre: 'rpg' as const,
    extra_genres: ['action' as const],
    platforms: ['pc' as const, 'xbox' as const],
    provider: 'wikidata',
    provider_id: 'Q1',
  };
}

/** Answers only by giving up, as the real fetch does with an aborted signal. */
function never(signal: AbortSignal | null | undefined): Promise<never> {
  return new Promise((_resolve, reject) =>
    signal?.addEventListener('abort', () => reject(signal.reason)),
  );
}

function json(body: unknown, status = 200): Promise<Response> {
  return Promise.resolve(
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }),
  );
}

let clients = 0;

/** A real supabase-js client whose requests end in `respond`, so no backend is reached. */
function setup(
  respond: (url: URL, signal: AbortSignal | null | undefined, hasSession: boolean) => Promise<Response>,
  timeoutMs = 5_000,
  persistSession = false,
) {
  if (persistSession) {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({
      access_token: 'fixture', refresh_token: 'fixture', user: { id: 'member-1' },
      expires_at: Math.floor(Date.now() / 1_000) + 3_600,
    }));
  }
  const fetchSpy = jasmine
    .createSpy('fetch')
    .and.callFake((input: RequestInfo | URL, init?: RequestInit) =>
      respond(new URL(String(input)), init?.signal, new Headers(init?.headers).get('Authorization') === 'Bearer fixture'),
    );
  const client = createClient('https://backend.test', 'test-key', {
    // Its own storage key: supabase-js warns about two clients sharing one.
    auth: {
      persistSession,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: persistSession ? SESSION_STORAGE_KEY : `spec-${++clients}`,
    },
    global: { fetch: fetchSpy },
  });
  TestBed.configureTestingModule({
    providers: [
      { provide: SupabaseService, useValue: { getClient: () => Promise.resolve(client) } },
      { provide: GAMES_TIMEOUT_MS, useValue: timeoutMs },
    ],
  });
  return { api: TestBed.inject(GamesApi), fetchSpy, client };
}

function load(api: GamesApi) {
  return api.listGames(new AbortController().signal);
}

describe('GamesApi', () => {
  beforeEach(() => localStorage.removeItem(SESSION_STORAGE_KEY));
  afterEach(() => localStorage.removeItem(SESSION_STORAGE_KEY));

  it('retries as a visitor once when the stored session is refused', async () => {
    const { api, fetchSpy, client } = setup((_url, _signal, hasSession) =>
      hasSession ? json({ message: 'Session refused' }, 401) : json([row('elden-ring', 'Elden Ring')]),
      5_000, true,
    );
    try {
      const games = await load(api).catch(() => []);
      expect(games.map((game) => game.slug)).toEqual(['elden-ring']);
      expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    } finally {
      await client.auth.dispose();
    }
  });

  it('rejects if the visitor retry also answers 401', async () => {
    const { api, fetchSpy, client } = setup(() => json({ message: 'Unauthorised' }, 401), 5_000, true);
    try {
      await expectAsync(load(api)).toBeRejected();
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    } finally {
      await client.auth.dispose();
    }
  });

  it('rejects when no answer comes within the deadline', async () => {
    const { api, fetchSpy } = setup((_url, signal) => never(signal), 20);

    await expectAsync(load(api)).toBeRejected();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('asks for the columns of a game and maps each row', async () => {
    let asked: string | null = null;
    const { api } = setup((url) => {
      asked = url.searchParams.get('select');
      return json([row('elden-ring', 'Elden Ring')]);
    });

    const games = await load(api);

    expect(asked as string | null).toBe(
      'id,slug,name,main_genre,extra_genres,platforms,provider,provider_id',
    );
    expect(games).toEqual([
      {
        id: 'elden-ring-id',
        slug: 'elden-ring',
        name: 'Elden Ring',
        mainGenre: 'rpg',
        extraGenres: ['action'],
        platforms: ['pc', 'xbox'],
        provider: 'wikidata',
        providerId: 'Q1',
      },
    ]);
  });

  it('sorts by name without regard to case', async () => {
    const { api } = setup(() =>
      json([row('cherry', 'Cherry'), row('banana', 'banana'), row('apple', 'Apple')]),
    );

    const games = await load(api);

    expect(games.map((game) => game.name)).toEqual(['Apple', 'banana', 'Cherry']);
  });

  it('reads the hidden games through the functions of the admin', async () => {
    const asked: string[] = [];
    const { api } = setup((url) => {
      asked.push(url.pathname);
      return json(url.pathname.endsWith('admin_hidden_game') ? [] : [row('celeste', 'Celeste')]);
    });
    const signal = new AbortController().signal;

    expect((await api.listHiddenGames(signal)).map((game) => game.id)).toEqual(['celeste-id']);
    expect(await api.hiddenGame('no-such-game', signal)).toBeNull();
    expect(asked).toEqual(['/rest/v1/rpc/admin_hidden_games', '/rest/v1/rpc/admin_hidden_game']);
  });

  it('tells a refusal of the admin call from a server that fails', async () => {
    let status = 403;
    const { api } = setup(() => json({ code: status === 403 ? '42501' : 'XX000', message: 'no' }, status));

    await expectAsync(api.setGameHidden('celeste-id', true))
      .toBeRejectedWith(jasmine.objectContaining({ problem: 'notAllowed' }));
    status = 500;
    await expectAsync(api.listHiddenGames(new AbortController().signal))
      .toBeRejectedWith(jasmine.objectContaining({ problem: 'unavailable' }));
  });
});
