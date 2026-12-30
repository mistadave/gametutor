import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { SessionService } from '@core/session.service';
import { FakeSessionService } from '@core/session.testing';

import { LinksApi } from '../../../links';
import { CATALOGUE_ROUTES } from '../..';
import { GamesApi, GamesError } from '../../data/games.api';
import { EXAMPLE_GAMES, FakeGamesApi } from '../../data/games.testing';
import { Game } from '../../model/game';

const ELDEN_RING: Game = {
  id: 'elden-ring-id',
  slug: 'elden-ring',
  name: 'Elden Ring',
  mainGenre: 'rpg',
  extraGenres: ['action'],
  platforms: ['pc', 'playstation', 'xbox'],
  provider: 'wikidata',
  providerId: 'Q64826862',
};

/** A tutorial as LinksApi answers it. */
const TUTORIAL = {
  id: 'kept',
  url: 'https://example.com/kept',
  title: 'Link kept',
  type: 'video',
  language: 'en',
  tags: [],
  description: '',
  pseudonym: 'Kim',
  createdAt: new Date(2026, 0, 1),
  upvotes: 0,
  removedAt: null,
  removalReason: null,
};

describe('GamePageComponent', () => {
  let api: FakeGamesApi;
  let gameLinks: jasmine.Spy;
  let hiddenGameLinks: jasmine.Spy;
  let session: FakeSessionService;

  beforeEach(() => {
    api = new FakeGamesApi();
    session = new FakeSessionService();
    gameLinks = jasmine.createSpy('gameLinks').and.resolveTo([]);
    hiddenGameLinks = jasmine.createSpy('hiddenGameLinks').and.resolveTo([TUTORIAL]);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'games', children: CATALOGUE_ROUTES }]),
        { provide: GamesApi, useValue: api },
        {
          provide: LinksApi,
          useValue: { gameLinks, hiddenGameLinks, linkCounts: () => Promise.resolve(new Map()) },
        },
        { provide: SessionService, useValue: session },
      ],
    });
  });

  /** Waits for the load and renders it: with zone.js the fixture does not do that by itself. */
  async function settle(harness: RouterTestingHarness) {
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  async function open(url: string) {
    const harness = await RouterTestingHarness.create(url);
    await settle(harness);
    return harness;
  }

  function page(harness: RouterTestingHarness) {
    return harness.routeNativeElement as HTMLElement;
  }

  function heading(harness: RouterTestingHarness) {
    return page(harness).querySelector('h1')?.textContent;
  }

  /** The label of a button or link, without the space around its symbol. */
  function label(element: Element | null | undefined) {
    return element?.textContent?.replace(/\s+/g, ' ').trim();
  }

  function control(harness: RouterTestingHarness, name: string) {
    return [...page(harness).querySelectorAll<HTMLElement>('button, a')].find((element) => label(element) === name);
  }

  function title() {
    return TestBed.inject(Title).getTitle();
  }

  it('shows the game of a direct address', async () => {
    const harness = await open('/games/celeste');

    expect(heading(harness)).toBe('Celeste');
  });

  it('says plainly that there are no tutorials, and shows no invented links or numbers', async () => {
    const harness = await open('/games/baldurs-gate-3');
    await settle(harness);
    const box = page(harness).querySelector('app-status-message');

    expect(box?.getAttribute('role')).toBe('status');
    expect(box?.querySelector('p')?.textContent).toBe('Nobody has added a link for this game yet.');
    // The Wikidata entry of the header and "Sign in" in the section are the only links on the page.
    expect(page(harness).querySelectorAll('a').length).toBe(2);
    expect([...page(harness).querySelectorAll('section a, section button, section li')].map(label)).toEqual(['Sign in']);
  });

  it('reads the links of the new slug when another game opens', async () => {
    const harness = await open('/games/celeste');
    await harness.navigateByUrl('/games/baldurs-gate-3');
    await settle(harness);

    expect(gameLinks).toHaveBeenCalledWith('baldurs-gate-3', jasmine.any(AbortSignal));
  });

  describe('when the games cannot be loaded', () => {
    beforeEach(() => {
      api.fail();
      spyOn(console, 'error');
    });

    it('says so below the way back and offers to reload', async () => {
      const harness = await open('/games/celeste');
      const [back, box] = [...page(harness).children];

      expect(label(back)).toBe('Back to games');
      expect(box?.getAttribute('role')).toBe('alert');
      expect(box?.querySelector('h2')?.textContent).toBe("This game can't be loaded");
      expect(box?.querySelector('p')?.textContent).toBe(
        'The game database is not responding. It may be paused after a quiet period. Try again in a few minutes. If it still fails, tell the group\'s admin.',
      );
      expect(control(harness, 'Reload game')?.classList).toContain('primary');
      expect(page(harness).textContent).not.toContain('Game not found');
    });

    it('loads again on "Reload game" and then shows the game', async () => {
      const harness = await open('/games/celeste');
      api.answer(EXAMPLE_GAMES);

      control(harness, 'Reload game')?.click();
      harness.detectChanges();

      expect(page(harness).textContent).toContain('Loading game…');

      await settle(harness);

      expect(heading(harness)).toBe('Celeste');
      expect(api.calls).toBe(2);
    });
  });

  describe('for an address without a game', () => {
    beforeEach(() => api.answer([ELDEN_RING, ...EXAMPLE_GAMES]));

    for (const slug of ['no-such-game', 'Elden-Ring']) {
      it(`shows one box "Game not found" and nothing else for "${slug}"`, async () => {
        const harness = await open(`/games/${slug}`);
        const box = page(harness).querySelector('app-status-message');
        const links = page(harness).querySelectorAll('a');

        expect(page(harness).children.length).toBe(1);
        expect(box?.getAttribute('role')).toBe('status');
        expect(box?.querySelector('h1')?.textContent).toBe('Game not found');
        expect(box?.querySelector('p')?.textContent).toBe('This game is not in the catalogue.');
        expect(page(harness).querySelectorAll('button').length).toBe(0);
        expect(links.length).toBe(1);
        expect(label(links[0])).toBe('Back to games');
        expect(links[0]?.getAttribute('href')).toBe('/games');
        expect(links[0]?.classList).toContain('primary');
      });
    }
  });

  describe('"Back to games"', () => {
    it('goes back in the history to the same search when the visitor came from a tile', async () => {
      const harness = await RouterTestingHarness.create();
      TestBed.inject(Router).setUpLocationChangeListener();
      await harness.navigateByUrl('/games?q=cel');
      await settle(harness);
      page(harness).querySelector<HTMLAnchorElement>('a[href="/games/celeste"]')?.click();
      await settle(harness);
      const back = spyOn(TestBed.inject(Location), 'back').and.callThrough();

      control(harness, 'Back to games')?.click();
      // The history reports the change one task later.
      await new Promise((done) => setTimeout(done));
      await settle(harness);

      expect(back).toHaveBeenCalledTimes(1);
      expect(TestBed.inject(Router).url).toBe('/games?q=cel');
      expect(page(harness).querySelectorAll('app-game-tile').length).toBe(1);
    });

    it('opens the whole catalogue after a direct visit', async () => {
      const harness = await open('/games/celeste');
      const back = spyOn(TestBed.inject(Location), 'back');

      control(harness, 'Back to games')?.click();
      await settle(harness);

      expect(back).not.toHaveBeenCalled();
      expect(TestBed.inject(Router).url).toBe('/games');
      expect(page(harness).querySelectorAll('app-game-tile').length).toBe(EXAMPLE_GAMES.length);
    });
  });

  describe('title of the browser tab', () => {
    beforeEach(() => TestBed.inject(Title).setTitle('the page before'));

    it('names the game', async () => {
      api.answer([ELDEN_RING]);

      await open('/games/elden-ring');

      expect(title()).toBe('Elden Ring · Gametutor');
    });
  });

  describe('visibility of a game', () => {
    const [, celeste] = EXAMPLE_GAMES;

    /** No whenStable: a held call never ends. Twice, as an answer can start the next read. */
    async function flush(harness: RouterTestingHarness) {
      for (let round = 0; round < 2; round++) {
        await new Promise((done) => setTimeout(done));
        harness.detectChanges();
      }
    }

    async function press(harness: RouterTestingHarness, name: string) {
      control(harness, name)!.click();
      harness.detectChanges();
      await flush(harness);
    }

    const asAdmin = () => session.set({ status: 'admin', userId: 'admin-1' });
    const dialog = (harness: RouterTestingHarness) => page(harness).querySelector<HTMLDialogElement>(':scope > app-dialog > dialog');
    const confirm = (harness: RouterTestingHarness) => dialog(harness)!.querySelector<HTMLButtonElement>('button.danger')!;
    const announced = (harness: RouterTestingHarness) =>
      page(harness).querySelector(':scope > [role="status"].visually-hidden')?.textContent;
    const reportButton = (harness: RouterTestingHarness) => page(harness).querySelector('button[data-report]');

    /** Renders the answer, and so closes the dialog, which reports that with the next frame. */
    async function closed(harness: RouterTestingHarness) {
      await flush(harness);
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      await flush(harness);
    }

    it('asks only the public catalogue for a member, who gets no action', async () => {
      session.set({ status: 'member', userId: 'member-1' });
      const hidden = spyOn(api, 'hiddenGame');

      const shown = await open('/games/celeste');
      expect(control(shown, 'Hide game')).toBeUndefined();

      await shown.navigateByUrl('/games/no-such-game');
      await settle(shown);
      expect(heading(shown)).toBe('Game not found');
      expect(hidden).not.toHaveBeenCalled();
    });

    it('hides after a confirmation, keeps the page on a failure and offers to try again', async () => {
      asAdmin();
      gameLinks.and.resolveTo([TUTORIAL]);
      let fail!: (error: Error) => void;
      const write = spyOn(api, 'setGameHidden').and.callFake(() => new Promise((_done, reject) => (fail = reject)));
      const harness = await open('/games/celeste');
      await flush(harness);
      expect(reportButton(harness)).not.toBeNull();

      await press(harness, 'Hide game');
      expect(dialog(harness)!.textContent).toContain(
        'Celeste will disappear from the public catalogue. Its tutorial links will be kept.',
      );
      confirm(harness).click();
      confirm(harness).click();
      harness.detectChanges();
      expect(label(confirm(harness))).toBe('Hiding game…');
      expect(write.calls.allArgs()).toEqual([['celeste-id', true]]);

      fail(new GamesError('unavailable'));
      await flush(harness);
      expect(dialog(harness)!.open).toBeTrue();
      expect(dialog(harness)!.textContent).toContain("Game visibility couldn't be changed. Try again.");
      expect(page(harness).textContent).not.toContain('Hidden from the public catalogue');

      write.and.resolveTo();
      api.answer(EXAMPLE_GAMES.filter((game) => game !== celeste));
      confirm(harness).click();
      await closed(harness);

      expect(dialog(harness)!.open).toBeFalse();
      expect(heading(harness)).toBe('Celeste');
      expect(page(harness).textContent).toContain('Hidden from the public catalogue');
      expect(document.activeElement).toBe(control(harness, 'Show game')!);
      expect(announced(harness)).toBe('Game hidden.');
      // The shared store is read again, and the tutorials now come from the admin's read.
      expect(api.calls).toBe(2);
      expect(hiddenGameLinks).toHaveBeenCalledWith('celeste', jasmine.any(AbortSignal));
      expect(page(harness).textContent).toContain('Link kept');
      expect(reportButton(harness)).toBeNull();
      expect(page(harness).querySelector('app-tutorials-section .title button')).toBeNull();
    });

    it('shows a hidden game again, and drops the hidden page with the role', async () => {
      asAdmin();
      api.answer([]);
      spyOn(api, 'hiddenGame').and.resolveTo(celeste);
      const write = spyOn(api, 'setGameHidden').and.resolveTo();
      const harness = await open('/games/celeste');
      await flush(harness);
      expect(page(harness).textContent).toContain('Hidden from the public catalogue');

      session.set({ status: 'signedOut' });
      await flush(harness);
      expect(heading(harness)).toBe('Game not found');
      expect(page(harness).textContent).not.toContain('Celeste');
      expect(page(harness).textContent).not.toContain('Link kept');

      asAdmin();
      await flush(harness);
      api.answer([celeste]);
      await press(harness, 'Show game');

      expect(write).toHaveBeenCalledWith('celeste-id', false);
      expect(page(harness).textContent).not.toContain('Hidden from the public catalogue');
      expect(document.activeElement).toBe(control(harness, 'Hide game')!);
      expect(announced(harness)).toBe('Game is visible again.');
      expect(gameLinks).toHaveBeenCalledWith('celeste', jasmine.any(AbortSignal));
    });

    it('leaves another game alone when the answer for the one before comes late', async () => {
      asAdmin();
      let done!: () => void;
      spyOn(api, 'setGameHidden').and.callFake(() => new Promise((resolve) => (done = resolve)));
      const harness = await open('/games/celeste');
      await press(harness, 'Hide game');
      confirm(harness).click();

      await harness.navigateByUrl('/games/baldurs-gate-3');
      await flush(harness);
      done();
      await flush(harness);

      expect(heading(harness)).toBe("Baldur's Gate 3");
      expect(page(harness).textContent).not.toContain('Hidden from the public catalogue');
      expect(control(harness, 'Hide game')?.hasAttribute('aria-disabled')).toBeFalse();
      expect(announced(harness)).toBe('');
    });
  });
});
