import { TestBed } from '@angular/core/testing';
import { createClient } from '@supabase/supabase-js';

import { SESSION_STORAGE_KEY, SupabaseService } from '@core/supabase.service';
import { LinksApi, LinksError, LinksProblem } from './links.api';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

let clients = 0;

/** A real supabase-js client whose requests end in `respond`, so no backend is reached. */
function setup(respond: (signal?: AbortSignal | null) => Response | Promise<Response> = () => json([])) {
  const fetchSpy = jasmine
    .createSpy('fetch')
    .and.callFake(async (_input: RequestInfo | URL, init?: RequestInit) => respond(init?.signal));
  const client = createClient('https://backend.test', 'test-key', {
    auth: { persistSession: false, autoRefreshToken: false, storageKey: `links-spec-${++clients}` },
    global: { fetch: fetchSpy },
  });
  TestBed.configureTestingModule({
    providers: [{ provide: SupabaseService, useValue: { getClient: () => Promise.resolve(client) } }],
  });
  return { api: TestBed.inject(LinksApi), fetchSpy };
}

function problem(name: LinksProblem) {
  return jasmine.objectContaining({ name: 'LinksError', problem: name });
}

function load(api: LinksApi) {
  return api.gameLinks('elden-ring', new AbortController().signal);
}

describe('LinksApi', () => {
  beforeEach(() => localStorage.removeItem(SESSION_STORAGE_KEY));
  afterEach(() => localStorage.removeItem(SESSION_STORAGE_KEY));

  it('turns the rows of the database into TutorialLink objects', async () => {
    const full = {
      id: 'link-1',
      url: 'https://example.com/guide',
      title: 'A guide',
      type: 'video',
      language: 'de',
      tags: ['beginners'],
      description: 'Helps at the start.',
      pseudonym: 'Racer',
      created_at: '2026-12-20T10:00:00+00:00',
      removed_at: '2026-12-22T10:00:00+00:00',
      removal_reason: 'Off topic',
    };
    const bare = {
      id: 'link-2',
      url: 'https://example.com/other',
      title: 'Another one',
      type: 'article',
      language: 'en',
      tags: [],
      description: null,
      pseudonym: null,
      created_at: '2026-12-21T10:00:00+00:00',
      removed_at: null,
      removal_reason: null,
    };
    const { api, fetchSpy } = setup(() => json([full, bare]));

    await expectAsync(load(api)).toBeResolvedTo([
      {
        id: 'link-1',
        url: 'https://example.com/guide',
        title: 'A guide',
        type: 'video',
        language: 'de',
        tags: ['beginners'],
        description: 'Helps at the start.',
        pseudonym: 'Racer',
        createdAt: new Date('2026-12-20T10:00:00Z'),
        upvotes: 0,
        removedAt: new Date('2026-12-22T10:00:00Z'),
        removalReason: 'Off topic',
      },
      {
        id: 'link-2',
        url: 'https://example.com/other',
        title: 'Another one',
        type: 'article',
        language: 'en',
        tags: [],
        description: '',
        pseudonym: null,
        createdAt: new Date('2026-12-21T10:00:00Z'),
        upvotes: 0,
        removedAt: null,
        removalReason: null,
      },
    ]);
    const [input] = fetchSpy.calls.mostRecent().args as [RequestInfo | URL];
    expect(new URL(String(input)).pathname).toBe('/rest/v1/rpc/game_links');
  });

  const refusals: [number, { code: string; message: string }, LinksProblem][] = [
    [401, { code: 'refused', message: 'any' }, 'notAllowed'],
    [403, { code: '42501', message: 'not_allowed' }, 'notAllowed'],
    [400, { code: '23514', message: 'check the links_url constraint' }, 'invalidAddress'],
    [429, { code: 'PT429', message: 'link_rate_limit' }, 'rateLimited'],
    [400, { code: 'P0001', message: 'no_such_game' }, 'noSuchGame'],
    [400, { code: 'P0001', message: 'no_such_link' }, 'noSuchLink'],
    [400, { code: 'P0001', message: 'link_removed' }, 'linkRemoved'],
    [500, { code: 'unknown', message: 'boom' }, 'unreachable'],
  ];
  for (const [status, error, expected] of refusals) {
    it(`reports ${expected} for status ${status} and code ${error.code}`, async () => {
      const { api } = setup(() => json(error, status));

      await expectAsync(load(api)).toBeRejectedWith(problem(expected));
    });
  }

  it('reads the own links with their game and null columns', async () => {
    const row = {
      id: 'link-1',
      url: 'https://example.com/guide',
      title: 'A guide',
      type: 'video',
      language: 'de',
      tags: [],
      description: null,
      pseudonym: 'Racer',
      created_at: '2026-12-20T10:00:00+00:00',
      removed_at: null,
      removal_reason: null,
      game_slug: 'elden-ring',
      game_name: 'Elden Ring',
    };
    const { api, fetchSpy } = setup(() => json([row]));

    await expectAsync(api.myLinks(new AbortController().signal)).toBeResolvedTo([
      {
        id: 'link-1',
        url: 'https://example.com/guide',
        title: 'A guide',
        type: 'video',
        language: 'de',
        tags: [],
        description: '',
        pseudonym: 'Racer',
        createdAt: new Date('2026-12-20T10:00:00Z'),
        upvotes: 0,
        removedAt: null,
        removalReason: null,
        game: { slug: 'elden-ring', name: 'Elden Ring' },
      },
    ]);
    const [input] = fetchSpy.calls.mostRecent().args as [RequestInfo | URL];
    expect(new URL(String(input)).pathname).toBe('/rest/v1/rpc/my_links');
  });

  const change = {
    id: 'link-1',
    title: 'A guide',
    type: 'wiki' as const,
    language: 'fr' as const,
    tags: ['beginners'],
    description: 'Helps at the start.',
  };

  it('sends a change without an address, and a deletion with the id alone', async () => {
    const { api, fetchSpy } = setup(() => new Response(null, { status: 204 }));
    const sent = () => {
      const [input, init] = fetchSpy.calls.mostRecent().args as [RequestInfo | URL, RequestInit];
      return [new URL(String(input)).pathname, JSON.parse(String(init.body))];
    };

    await api.updateLink(change);
    expect(sent()).toEqual([
      '/rest/v1/rpc/update_link',
      {
        p_id: change.id,
        p_title: change.title,
        p_type: change.type,
        p_language: change.language,
        p_tags: change.tags,
        p_description: change.description,
      },
    ]);

    await api.deleteLink('link-1');
    expect(sent()).toEqual(['/rest/v1/rpc/delete_link', { p_id: 'link-1' }]);
  });

  for (const [message, expected] of [['link_removed', 'linkRemoved'], ['no_such_link', 'noSuchLink']] as const) {
    it(`reports ${expected} when a change or a deletion is refused with ${message}`, async () => {
      const { api } = setup(() => json({ code: 'P0001', message }, 400));

      await expectAsync(api.updateLink(change)).toBeRejectedWith(problem(expected));
      await expectAsync(api.deleteLink('link-1')).toBeRejectedWith(problem(expected));
    });
  }

  it('sends a removal with its reason, and a restoration with the id alone', async () => {
    const { api, fetchSpy } = setup(() => new Response(null, { status: 204 }));
    const sent = () => {
      const [input, init] = fetchSpy.calls.mostRecent().args as [RequestInfo | URL, RequestInit];
      return [new URL(String(input)).pathname, JSON.parse(String(init.body))];
    };

    await api.removeLink('link-1', 'Off topic');
    expect(sent()).toEqual(['/rest/v1/rpc/admin_remove_link', { p_id: 'link-1', p_reason: 'Off topic' }]);

    await api.restoreLink('link-1');
    expect(sent()).toEqual(['/rest/v1/rpc/admin_restore_link', { p_id: 'link-1' }]);
  });

  const moderation: [number, { code: string; message: string }, LinksProblem][] = [
    [403, { code: '42501', message: 'not_admin' }, 'notAllowed'],
    [400, { code: 'P0001', message: 'link_removed' }, 'linkRemoved'],
    [400, { code: 'P0001', message: 'no_such_link' }, 'noSuchLink'],
  ];
  for (const [status, error, expected] of moderation) {
    it(`reports ${expected} when a removal or a restoration is refused with ${error.message}`, async () => {
      const { api } = setup(() => json(error, status));

      await expectAsync(api.removeLink('link-1', 'Off topic')).toBeRejectedWith(problem(expected));
      await expectAsync(api.restoreLink('link-1')).toBeRejectedWith(problem(expected));
    });
  }

  it('asks once more as a visitor when the stored session is refused', async () => {
    localStorage.setItem(SESSION_STORAGE_KEY, 'refused');
    let requests = 0;
    const { api } = setup(() => (requests++ ? json([]) : json({ message: 'refused' }, 401)));

    await expectAsync(load(api)).toBeResolvedTo([]);
    expect(requests).toBe(2);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  const counts = (api: LinksApi) => api.linkCounts(new AbortController().signal);

  it('gives the number of links by slug, whatever order the rows have', async () => {
    const { api, fetchSpy } = setup(() => json([{ slug: 'doom', links: 12 }, { slug: 'celeste', links: 1 }]));

    await expectAsync(counts(api)).toBeResolvedTo(new Map([['celeste', 1], ['doom', 12]]));
    const [input] = fetchSpy.calls.mostRecent().args as [RequestInfo | URL];
    expect(new URL(String(input)).pathname).toBe('/rest/v1/rpc/link_counts');
  });

  it('reads the counts as a visitor once more when the stored session is refused', async () => {
    localStorage.setItem(SESSION_STORAGE_KEY, 'refused');
    let requests = 0;
    const { api } = setup(() =>
      requests++ ? json([{ slug: 'celeste', links: 2 }]) : json({ message: 'refused' }, 401),
    );

    await expectAsync(counts(api)).toBeResolvedTo(new Map([['celeste', 2]]));
    expect(requests).toBe(2);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('rejects the counts with a LinksError without an answer', async () => {
    const { api, fetchSpy } = setup();
    fetchSpy.and.rejectWith(new TypeError('Failed to fetch'));

    await expectAsync(counts(api)).toBeRejectedWith(problem('unreachable'));
  });

  it('never adds a link a second time as a visitor', async () => {
    localStorage.setItem(SESSION_STORAGE_KEY, 'refused');
    const { api, fetchSpy } = setup(() => json({ message: 'refused' }, 401));

    await expectAsync(
      api.addLink({
        slug: 'elden-ring',
        url: 'https://example.com/guide',
        title: 'A guide',
        type: 'video',
        language: 'de',
        tags: [],
        description: '',
      }),
    ).toBeRejectedWith(problem('notAllowed'));
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBe('refused');
  });

  const tags = (api: LinksApi) => api.linkTags(new AbortController().signal);

  it('gives the tags in use in the order of the database', async () => {
    const { api, fetchSpy } = setup(() => json([{ tag: 'build', uses: 3 }, { tag: 'boss', uses: 1 }]));

    await expectAsync(tags(api)).toBeResolvedTo(['build', 'boss']);
    const [input] = fetchSpy.calls.mostRecent().args as [RequestInfo | URL];
    expect(new URL(String(input)).pathname).toBe('/rest/v1/rpc/link_tags');
  });

  it('rejects the tags on a refusal and without an answer', async () => {
    const { api, fetchSpy } = setup(() => json({ code: '42501', message: 'permission denied' }, 403));

    await expectAsync(tags(api)).toBeRejectedWith(problem('notAllowed'));
    fetchSpy.and.rejectWith(new TypeError('Failed to fetch'));
    await expectAsync(tags(api)).toBeRejectedWith(problem('unreachable'));
  });

  it('sends every field of a new link and returns what became of it', async () => {
    let row = {};
    const { api, fetchSpy } = setup(() => json([row]));
    const link = {
      slug: 'elden-ring',
      url: 'https://example.com/guide',
      title: 'A guide',
      type: 'video' as const,
      language: 'de' as const,
      tags: ['beginners'],
      description: 'Helps at the start.',
    };
    const outcomes = [
      [{ outcome: 'added', link_id: 'link-1', link_title: 'A guide' }, { outcome: 'added', id: 'link-1' }],
      [{ outcome: 'listed', link_id: 'link-2', link_title: 'Old' }, { outcome: 'listed', id: 'link-2', title: 'Old' }],
      [{ outcome: 'removed', link_id: 'link-3', link_title: null }, { outcome: 'removed', id: 'link-3' }],
      [{ outcome: 'removed', link_id: null, link_title: null }, { outcome: 'removed', id: null }],
    ] as const;

    for (const [answer, result] of outcomes) {
      row = answer;
      await expectAsync(api.addLink(link)).toBeResolvedTo(result);
    }
    const [input, init] = fetchSpy.calls.mostRecent().args as [RequestInfo | URL, RequestInit];
    expect(new URL(String(input)).pathname).toBe('/rest/v1/rpc/add_link');
    expect(JSON.parse(String(init.body))).toEqual({
      p_slug: link.slug,
      p_url: link.url,
      p_title: link.title,
      p_type: link.type,
      p_language: link.language,
      p_tags: link.tags,
      p_description: link.description,
    });
  });

  it('gives up after ten seconds without an answer', async () => {
    const { api, fetchSpy } = setup(() => new Promise<Response>(() => undefined));
    let outcome: unknown;
    jasmine.clock().install();
    try {
      load(api).catch((error: unknown) => (outcome = error));
      for (let i = 0; i < 1000 && fetchSpy.calls.count() === 0; i++) await Promise.resolve();
      jasmine.clock().tick(10_001);
      for (let i = 0; i < 20; i++) await Promise.resolve();
    } finally {
      jasmine.clock().uninstall();
    }

    expect(outcome).toEqual(problem('unreachable'));
  });

  it('rejects an aborted read with a LinksError', async () => {
    // Like the real fetch: the request ends only when its signal does.
    const { api } = setup(
      (signal) => new Promise<Response>((_resolve, reject) => signal?.addEventListener('abort', () => reject(signal.reason))),
    );
    const controller = new AbortController();
    const reading = api.gameLinks('elden-ring', controller.signal);
    setTimeout(() => controller.abort());

    await expectAsync(reading).toBeRejectedWith(problem('unreachable'));
  });

  it('keeps the text of the server out of the error', async () => {
    const { api } = setup(() => json({ code: 'P0001', message: 'no_such_game for secret detail' }, 400));

    const error = await load(api).then(
      () => undefined,
      (rejected: unknown) => rejected,
    );

    expect(error).toBeInstanceOf(LinksError);
    expect(JSON.stringify(error)).not.toContain('secret detail');
    expect(String(error)).not.toContain('secret detail');
  });
});
