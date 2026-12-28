import { TestBed } from '@angular/core/testing';

import { YoutubeApi } from './youtube.api';

const VIDEO = 'https://www.youtube.com/watch?v=aB3-_6789xY';
const PLAYLIST = 'https://www.youtube.com/playlist?list=PLab-_12';
const OEMBED = 'https://www.youtube.com/oembed?format=json&url=';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

describe('YoutubeApi', () => {
  let api: YoutubeApi;
  let fetchSpy: jasmine.Spy<typeof fetch>;
  const never = () => new AbortController().signal;

  beforeEach(() => {
    api = TestBed.inject(YoutubeApi);
    // No test reaches YouTube.
    fetchSpy = spyOn(window, 'fetch').and.callFake(async () => json({ title: 'A title' }));
  });

  /** Like the real fetch: without an answer, the request ends only when its signal does. */
  const silent = () =>
    fetchSpy.and.callFake(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) =>
          init!.signal!.addEventListener('abort', () => reject(init!.signal!.reason)),
        ),
    );

  for (const address of [VIDEO, PLAYLIST]) {
    it(`asks without cookies and referrer for the title of ${address}`, async () => {
      await expectAsync(api.title(address, never())).toBeResolvedTo('A title');

      expect(fetchSpy.calls.allArgs()).toEqual([
        [
          OEMBED + encodeURIComponent(address),
          { credentials: 'omit', referrerPolicy: 'no-referrer', signal: jasmine.any(AbortSignal) },
        ],
      ]);
    });
  }

  it('trims the title', async () => {
    fetchSpy.and.callFake(async () => json({ title: '  All bosses \n' }));

    await expectAsync(api.title(VIDEO, never())).toBeResolvedTo('All bosses');
  });

  it('cuts a long title to 150 without splitting a character of two units', async () => {
    const titles: [string, string][] = [
      ['a'.repeat(151), 'a'.repeat(150)],
      [`${'a'.repeat(149)}\u{1F3AE}b`, 'a'.repeat(149)],
      [`${'a'.repeat(148)}\u{1F3AE}b`, `${'a'.repeat(148)}\u{1F3AE}`],
    ];
    for (const [sent, cut] of titles) {
      fetchSpy.and.callFake(async () => json({ title: sent }));

      await expectAsync(api.title(VIDEO, never())).toBeResolvedTo(cut);
    }
  });

  const failures: [string, () => Promise<Response>][] = [
    ['status 400', async () => json({ title: 'A title' }, 400)],
    ['status 404', async () => json({ title: 'A title' }, 404)],
    ['an answer that is no JSON', async () => new Response('<html>')],
    ['an answer of null', async () => json(null)],
    ['an empty title', async () => json({ title: '  ' })],
    ['no title', async () => json({})],
    ['a title that is not text', async () => json({ title: ['A title'] })],
    ['a network error', () => Promise.reject(new TypeError('Failed to fetch'))],
  ];
  for (const [name, answer] of failures) {
    it(`gives null for ${name}`, async () => {
      fetchSpy.and.callFake(answer);
      const consoleError = spyOn(console, 'error');

      await expectAsync(api.title(VIDEO, never())).toBeResolvedTo(null);
      expect(consoleError).not.toHaveBeenCalled();
    });
  }

  it('gives null after 5 seconds without answer', async () => {
    const deadline = new AbortController();
    const timeout = spyOn(AbortSignal, 'timeout').and.returnValue(deadline.signal);
    silent();
    const title = api.title(VIDEO, never());
    expect(timeout).toHaveBeenCalledOnceWith(5_000);

    deadline.abort();

    await expectAsync(title).toBeResolvedTo(null);
  });

  it('ends the request that is superseded', async () => {
    silent();
    const superseded = new AbortController();
    const title = api.title(VIDEO, superseded.signal);

    superseded.abort();

    await expectAsync(title).toBeResolvedTo(null);
  });
});
