import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { SessionService } from '@core/session.service';
import { FakeSessionService } from '@core/session.testing';

import { LinksApi } from '../../../links';
import { CATALOGUE_ROUTES } from '../..';
import { GamesApi } from '../../data/games.api';
import { EXAMPLE_GAMES, FakeGamesApi } from '../../data/games.testing';
import { Game } from '../../model/game';

const ELDEN_RING: Game = {
  slug: 'elden-ring',
  name: 'Elden Ring',
  mainGenre: 'rpg',
  extraGenres: ['action'],
  platforms: ['pc', 'playstation', 'xbox'],
  provider: 'wikidata',
  providerId: 'Q64826862',
};

describe('GamePageComponent', () => {
  let api: FakeGamesApi;
  let gameLinks: jasmine.Spy;

  beforeEach(() => {
    api = new FakeGamesApi();
    gameLinks = jasmine.createSpy('gameLinks').and.resolveTo([]);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'games', children: CATALOGUE_ROUTES }]),
        { provide: GamesApi, useValue: api },
        { provide: LinksApi, useValue: { gameLinks, linkCounts: () => Promise.resolve(new Map()) } },
        { provide: SessionService, useValue: new FakeSessionService() },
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

  /** Opens an address whose games never arrive: no whenStable, the load never ends. */
  async function openWaiting(url: string) {
    api.wait();
    const harness = await RouterTestingHarness.create(url);
    harness.detectChanges();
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

  it('shows the header of the game, then its tutorials', async () => {
    const harness = await open('/games/baldurs-gate-3');
    await settle(harness);
    // The dialog for adding a link is in the page too, closed and with a heading of its own.
    const headings = [...page(harness).querySelectorAll('h1, h2, h3')]
      .filter((h) => !h.closest('dialog'))
      .map((h) => `${h.tagName} ${h.textContent}`);

    expect(headings).toEqual(["H1 Baldur's Gate 3", 'H2 Tutorials', 'H3 No tutorials yet']);
    expect(page(harness).querySelector('app-game-header h1')).not.toBeNull();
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

  it('keeps the game on the page while its links are read again', async () => {
    spyOn(console, 'error');
    gameLinks.and.rejectWith(new Error('no answer'));
    const harness = await open('/games/baldurs-gate-3');
    await settle(harness);
    gameLinks.and.returnValue(new Promise(() => undefined));

    [...page(harness).querySelectorAll('button')].find((button) => button.textContent === 'Reload links')!.click();
    harness.detectChanges();

    expect(page(harness).textContent).toContain('Loading links…');
    expect(page(harness).textContent).not.toContain('Loading game…');
    expect(api.calls).toBe(1);
  });

  it('opens from the list without asking for the games again', async () => {
    const harness = await open('/games');

    page(harness).querySelector<HTMLAnchorElement>('a[href="/games/celeste"]')?.click();
    await settle(harness);

    expect(heading(harness)).toBe('Celeste');
    expect(api.calls).toBe(1);
  });

  describe('while the games are loading', () => {
    it('says so below the way back', async () => {
      const harness = await openWaiting('/games/celeste');
      const [back, box] = [...page(harness).children];

      expect(label(back)).toBe('Back to games');
      expect(box?.tagName).toBe('APP-STATUS-MESSAGE');
      expect(box?.getAttribute('role')).toBe('status');
      expect(label(box)).toBe('Loading game…');
      expect(page(harness).children.length).toBe(2);
    });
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

    it('keeps the cause for the console', async () => {
      await open('/games/celeste');

      expect(console.error).toHaveBeenCalledWith(
        jasmine.objectContaining({ message: 'the database does not answer' }),
      );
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

    it('moves the focus to "Back to games" when "Reload game" takes its own button away', async () => {
      const harness = await open('/games/celeste');
      api.answer(EXAMPLE_GAMES);
      const reload = control(harness, 'Reload game');
      reload?.focus();

      reload?.click();
      harness.detectChanges();

      expect(document.activeElement).toBe(control(harness, 'Back to games')!);

      await settle(harness);

      expect(document.activeElement).toBe(control(harness, 'Back to games')!);
    });

    it('keeps the focus on the way back when the reload finds no such game', async () => {
      const harness = await open('/games/no-such-game');
      api.answer(EXAMPLE_GAMES);
      const reload = control(harness, 'Reload game');
      reload?.focus();

      reload?.click();
      harness.detectChanges();
      await settle(harness);

      expect(heading(harness)).toBe('Game not found');
      expect(document.activeElement).toBe(control(harness, 'Back to games')!);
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

    it('leaves the focus alone on a direct visit', async () => {
      await open('/games/no-such-game');

      expect(document.activeElement).toBe(document.body);
    });

    it('says the same when the catalogue is empty', async () => {
      api.answer([]);

      const harness = await open('/games/elden-ring');

      expect(heading(harness)).toBe('Game not found');
    });
  });

  describe('"Back to games"', () => {
    it('is a secondary button with the arrow', async () => {
      const harness = await open('/games/celeste');
      const back = control(harness, 'Back to games');

      expect(back?.tagName).toBe('BUTTON');
      expect(back?.getAttribute('type')).toBe('button');
      expect(back?.classList).not.toContain('primary');
      expect(back?.querySelector('app-icon')).not.toBeNull();
    });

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

    it('says that there is no game for an unknown address', async () => {
      await open('/games/no-such-game');

      expect(title()).toBe('Game not found · Gametutor');
    });

    it('says only "Game" while loading', async () => {
      await openWaiting('/games/celeste');

      expect(title()).toBe('Game · Gametutor');
    });

    it('says only "Game" after a failure', async () => {
      api.fail();
      spyOn(console, 'error');

      await open('/games/celeste');

      expect(title()).toBe('Game · Gametutor');
    });

    it('follows from one game to the next, like the name', async () => {
      const harness = await open('/games/celeste');

      await harness.navigateByUrl('/games/pokemon-go');
      await settle(harness);

      expect(heading(harness)).toBe('Pokémon Go');
      expect(title()).toBe('Pokémon Go · Gametutor');
    });
  });
});
