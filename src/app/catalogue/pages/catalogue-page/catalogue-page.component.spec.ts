import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { SessionService } from '@core/session.service';
import { FakeSessionService } from '@core/session.testing';

import { LinksApi } from '../../../links';
import { GamesApi } from '../../data/games.api';
import { EXAMPLE_GAMES, FakeGamesApi } from '../../data/games.testing';
import { CataloguePageComponent } from './catalogue-page.component';

describe('CataloguePageComponent', () => {
  let api: FakeGamesApi;
  let linkCounts: jasmine.Spy<(abortSignal: AbortSignal) => Promise<ReadonlyMap<string, number>>>;
  let rankings: jasmine.Spy;
  let session: FakeSessionService;

  beforeEach(() => {
    api = new FakeGamesApi();
    session = new FakeSessionService();
    linkCounts = jasmine.createSpy('linkCounts').and.resolveTo(new Map());
    rankings = jasmine.createSpy('gameRankings').and.resolveTo(new Map());
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'games', component: CataloguePageComponent }]),
        { provide: GamesApi, useValue: api },
        { provide: LinksApi, useValue: { linkCounts, gameRankings: rankings } },
        { provide: SessionService, useValue: session },
      ],
    });
  });

  /** Waits for the load and renders it: with zone.js the fixture does not do that by itself. */
  async function render(): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(CataloguePageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows one tile per game in a list, in the order of the store', async () => {
    const page = await render();

    const names = [...page.querySelectorAll('ul > li > app-game-tile h2')].map((h2) => h2.textContent);
    expect(names).toEqual(EXAMPLE_GAMES.map((game) => game.name));
    expect(page.querySelectorAll('li').length).toBeGreaterThanOrEqual(EXAMPLE_GAMES.length);
    expect(page.querySelector('h1')?.textContent).toBe('Games');
  });

  it('keeps a ranked sort in the URL and leaves tied games in alphabetical order', async () => {
    const [first, second, third] = EXAMPLE_GAMES;
    api.answer([first, second, third]);
    rankings.and.resolveTo(new Map([
      [first.slug, { popular: 5, trending: 0 }],
      [second.slug, { popular: 1, trending: 3 }],
      [third.slug, { popular: 5, trending: 4 }],
    ]));
    const harness = await RouterTestingHarness.create('/games?sort=popular');
    await harness.fixture.whenStable();
    harness.detectChanges();
    const page = harness.routeNativeElement!;
    const names = () => [...page.querySelectorAll('app-game-tile h2')].map((heading) => heading.textContent);

    expect(names()).toEqual([first.name, third.name, second.name]);
    const select = page.querySelector('select')!;
    expect(select.value).toBe('popular');
    select.value = 'trending';
    select.dispatchEvent(new Event('change'));
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toBe('/games?sort=trending');
    expect(names()).toEqual([third.name, second.name, first.name]);
  });

  describe('the number of links', () => {
    function open() {
      const fixture = TestBed.createComponent(CataloguePageComponent);
      fixture.detectChanges();
      const page = fixture.nativeElement as HTMLElement;
      /** Lets the answers arrive. No whenStable: a held read never ends. */
      const settle = async () => {
        await new Promise((done) => setTimeout(done));
        fixture.detectChanges();
      };
      const numbers = () => [...page.querySelectorAll('li a .count')].map((line) => line.textContent?.trim());
      const names = () => [...page.querySelectorAll('li h2')].map((h2) => h2.textContent);
      return { fixture, page, settle, numbers, names };
    }

    /** The counts stay away until the test answers. */
    function hold() {
      const held: ((counts: Record<string, number>) => void)[] = [];
      linkCounts.and.callFake(
        () => new Promise((resolve) => held.push((counts) => resolve(new Map(Object.entries(counts))))),
      );
      return held;
    }

    const unknown = EXAMPLE_GAMES.map(() => '');

    it('shows the tiles first and puts each number on its own tile when it arrives, moving nothing', async () => {
      const held = hold();
      const { page, settle, numbers, names } = open();
      document.body.appendChild(page);
      await settle();
      const places = () =>
        [...page.querySelectorAll('li a')].map((a) => JSON.stringify(a.getBoundingClientRect()));
      const before = places();

      expect(numbers()).toEqual(unknown);
      expect(page.querySelector('app-status-message')).toBeNull();

      held[0]({ 'pokemon-go': 12, celeste: 1, doom: 1 });
      await settle();

      // The order stays the one of the store, also for games with the same number.
      expect(names()).toEqual(EXAMPLE_GAMES.map((game) => game.name));
      expect(numbers()).toEqual([
        'No links yet',
        '1 link',
        '1 link',
        'No links yet',
        'No links yet',
        '12 links',
        'No links yet',
      ]);
      expect(places()).toEqual(before);
      expect(page.querySelector('app-status-message')).toBeNull();
      page.remove();
    });
  });

  describe('while there are no tiles to show', () => {
    const ERROR_BODY =
      'The game database is not responding. It may be paused after a quiet period. ' +
      "Try again in a few minutes. If it still fails, tell the group's admin.";

    function open() {
      const fixture = TestBed.createComponent(CataloguePageComponent);
      fixture.detectChanges();
      const page = fixture.nativeElement as HTMLElement;
      const settle = async () => {
        await fixture.whenStable();
        fixture.detectChanges();
      };
      return { fixture, page, settle };
    }

    const message = (page: HTMLElement) => page.querySelector('app-status-message');

    it('says that there are no games yet when the catalogue is empty', async () => {
      api.answer([]);
      const { page, settle } = open();
      await settle();

      expect(message(page)?.getAttribute('role')).toBe('status');
      expect(message(page)?.querySelector('h2')?.textContent).toBe('No games yet');
      expect(message(page)?.querySelector('p')?.textContent).toBe('The catalogue is empty. Check back soon.');
      expect(page.querySelector('ul')).toBeNull();
    });

    it('says that the games cannot be loaded and offers to reload, without calling the catalogue empty', async () => {
      spyOn(console, 'error');
      api.fail();
      const { page, settle } = open();
      await settle();

      expect(message(page)?.getAttribute('role')).toBe('alert');
      expect(message(page)?.querySelector('h2')?.textContent).toBe("Games can't be loaded");
      expect(message(page)?.querySelector('p')?.textContent).toBe(ERROR_BODY);
      const button = page.querySelector('button');
      expect(button?.textContent?.trim()).toBe('Reload games');
      expect(button?.getAttribute('type')).toBe('button');
      expect(button?.classList).toContain('primary');
      expect(page.textContent).not.toContain('No games yet');
      expect(page.querySelector('app-game-tile')).toBeNull();
    });
  });

  describe('search and address', () => {
    async function visit(url = '/games') {
      const harness = await RouterTestingHarness.create(url);
      const router = TestBed.inject(Router);
      const settle = async () => {
        await harness.fixture.whenStable();
        harness.detectChanges();
      };
      await settle();
      const page = harness.routeNativeElement as HTMLElement;

      const input = () => page.querySelector('input') as HTMLInputElement;
      const type = async (text: string) => {
        input().value = text;
        input().dispatchEvent(new Event('input'));
        await settle();
      };
      const names = () => [...page.querySelectorAll('app-game-tile h2')].map((h2) => h2.textContent);
      const count = () => page.querySelector('[aria-live="polite"]')?.textContent?.trim();
      const clearButtons = () =>
        [...page.querySelectorAll('button')].filter((b) => b.textContent?.trim() === 'Clear filters');
      const query = () => router.parseUrl(router.url).queryParams;

      return { page, router, settle, input, type, names, count, clearButtons, query };
    }

    it('narrows the tiles while typing and writes the text into the address', async () => {
      const { router, type, names } = await visit();
      const navigate = spyOn(router, 'navigate').and.callThrough();

      await type('d');
      expect(names()).toEqual(["Baldur's Gate 3", 'Doom', 'Doom', 'The Legend of Zelda: Breath of the Wild']);
      await type('doo');
      expect(names()).toEqual(['Doom', 'Doom']);
      expect(router.url).toBe('/games?q=doo');
      expect(navigate.calls.mostRecent().args[1]).toEqual(
        jasmine.objectContaining({ replaceUrl: true, scroll: 'manual' }),
      );
    });

    it('shows the text and the matching tiles of a shared address', async () => {
      const { input, names } = await visit('/games?q=zelda');

      expect(input().value).toBe('zelda');
      expect(names()).toEqual(['The Legend of Zelda: Breath of the Wild']);
    });

    it('says that nothing was found and brings all games back with Clear filters', async () => {
      const { page, router, type, names, count, clearButtons, settle } = await visit();

      await type('nothing like this');

      const box = page.querySelector('app-status-message') as HTMLElement;
      expect(box.getAttribute('role')).toBe('status');
      expect(box.querySelector('h2')?.textContent).toBe('No games found');
      expect(box.querySelector('p')?.textContent).toBe('No game matches your search and filters.');
      expect(page.querySelector('ul')).toBeNull();
      expect(count()).toBe(`0 of ${EXAMPLE_GAMES.length} games`);

      const button = box.querySelector('button') as HTMLButtonElement;
      expect(button.textContent?.trim()).toBe('Clear filters');
      expect(button.classList).toContain('primary');
      button.click();
      await settle();

      expect(router.url).toBe('/games');
      expect(names().length).toBe(EXAMPLE_GAMES.length);
      expect(clearButtons().length).toBe(0);
    });
  });

  describe('genre and platform filters', () => {
    async function visit(url = '/games') {
      const harness = await RouterTestingHarness.create(url);
      const router = TestBed.inject(Router);
      const settle = async () => {
        await harness.fixture.whenStable();
        harness.detectChanges();
      };
      await settle();
      const page = harness.routeNativeElement as HTMLElement;

      const group = (label: string) =>
        [...page.querySelectorAll<HTMLElement>('[role="group"]')].find(
          (g) => document.getElementById(g.getAttribute('aria-labelledby') ?? '')?.textContent?.trim() === label,
        );
      const buttons = (label: string) => [...(group(label)?.querySelectorAll('button') ?? [])];
      const offered = (label: string) => buttons(label).map((b) => b.textContent?.trim());
      const button = (name: string) =>
        [...page.querySelectorAll('button')].find((b) => b.textContent?.trim() === name) as HTMLButtonElement;
      const press = async (name: string) => {
        button(name).click();
        await settle();
      };
      const pressed = () =>
        [...page.querySelectorAll('button[aria-pressed="true"]')].map((b) => b.textContent?.trim());
      const slugs = () =>
        [...page.querySelectorAll('a[href^="/games/"]')].map((a) => a.getAttribute('href')!.slice('/games/'.length));
      const count = () => page.querySelector('[aria-live="polite"]')?.textContent?.trim();

      return { page, router, settle, group, offered, button, press, pressed, slugs, count };
    }

    it('takes either genre of the pressed ones and only the pressed platform', async () => {
      const { press, pressed, slugs, router, count } = await visit();

      await press('Shooter');
      await press('RPG');
      expect(slugs()).toEqual([
        'baldurs-gate-3',
        'doom',
        'doom-2016',
        'the-legend-of-zelda-breath-of-the-wild',
      ]);
      expect(router.url).toBe('/games?genre=rpg&genre=shooter');

      await press('Nintendo');
      expect(slugs()).toEqual(['doom-2016', 'the-legend-of-zelda-breath-of-the-wild']);
      expect(pressed()).toEqual(['RPG', 'Shooter', 'Nintendo']);
      expect(router.url).toBe('/games?genre=rpg&genre=shooter&platform=nintendo');
      expect(count()).toBe(`2 of ${EXAMPLE_GAMES.length} games`);
    });

    it('shows the chosen filters beside the count and removes one of them', async () => {
      const { page, router, settle, slugs } = await visit('/games?genre=rpg&genre=shooter&platform=nintendo');
      const chosen = () => [...page.querySelectorAll<HTMLButtonElement>('.result button[aria-label]')];

      expect(chosen().map((b) => b.getAttribute('aria-label'))).toEqual([
        'Remove filter RPG',
        'Remove filter Shooter',
        'Remove filter Nintendo',
      ]);

      chosen()[0].click();
      await settle();

      expect(router.url).toBe('/games?genre=shooter&platform=nintendo');
      expect(slugs()).toEqual(['doom-2016']);
      expect(document.activeElement).toBe(page.querySelector('input'));
    });

    it('empties search, genre and platform together with Clear filters', async () => {
      const { press, pressed, slugs, router, page } = await visit('/games?q=doo&genre=shooter&platform=nintendo');
      expect(slugs()).toEqual(['doom-2016']);

      await press('Clear filters');

      expect(router.url).toBe('/games');
      expect(pressed()).toEqual([]);
      expect(page.querySelector('input')!.value).toBe('');
      expect(slugs().length).toBe(EXAMPLE_GAMES.length);
    });
  });

  describe('the views of the admin', () => {
    const [first, second] = EXAMPLE_GAMES;

    async function visit(url: string) {
      const harness = await RouterTestingHarness.create(url);
      // No whenStable: a held read never ends. Twice, as a new address starts a read first.
      const settle = async () => {
        for (let round = 0; round < 2; round++) {
          await new Promise((done) => setTimeout(done));
          harness.detectChanges();
        }
      };
      await settle();
      const page = harness.routeNativeElement as HTMLElement;
      const button = (name: string) =>
        [...page.querySelectorAll('button')].find((b) => b.textContent?.trim() === name);
      const press = async (name: string) => {
        button(name)!.click();
        await settle();
      };
      const names = () => [...page.querySelectorAll('app-game-tile h2')].map((h2) => h2.textContent);
      const address = () => TestBed.inject(Router).url;
      return { page, settle, button, press, names, address };
    }

    const asAdmin = (userId = 'admin-1') => session.set({ status: 'admin', userId });

    it('switches to the hidden games and back, keeping the search in the address', async () => {
      asAdmin();
      spyOn(api, 'listHiddenGames').and.resolveTo([first, second]);
      const { page, press, names, address } = await visit('/games?q=a&sort=popular');

      await press('Hidden games');

      expect(address()).toBe('/games?q=a&sort=popular&view=hidden');
      expect(names()).toEqual([first.name]);
      // The public counts and rankings know nothing of hidden games.
      expect(page.querySelector('li .count')?.textContent?.trim()).toBe('');
      expect(page.querySelector('select')).toBeNull();

      await press('Public games');

      expect(address()).toBe('/games?q=a&sort=popular');
      expect(names().length).toBeGreaterThan(1);
    });

    it('offers to reload the hidden games and says when there are none', async () => {
      asAdmin();
      spyOn(console, 'error');
      const hidden = spyOn(api, 'listHiddenGames').and.rejectWith(new Error('down'));
      const { page, button, press } = await visit('/games?view=hidden');

      expect(page.querySelector('app-status-message')?.textContent).toContain("Hidden games couldn't be loaded.");
      expect(button('Public games')).toBeDefined();

      hidden.and.resolveTo([]);
      await press('Reload hidden games');

      expect(page.querySelector('app-status-message')?.textContent).toContain('There are no hidden games.');
      expect(document.activeElement).toBe(page.querySelector('h1'));
      expect(button('Public games')).toBeDefined();
    });

    it('shows nothing of the hidden games without the role, also not a late answer', async () => {
      const held: ((games: typeof EXAMPLE_GAMES) => void)[] = [];
      const hidden = spyOn(api, 'listHiddenGames').and.callFake(
        () => new Promise((resolve) => held.push(resolve)),
      );
      api.answer([second]);
      const { button, settle, names } = await visit('/games?view=hidden');

      // A visitor with the address of the admin reads the public catalogue.
      expect(hidden).not.toHaveBeenCalled();
      expect(button('Hidden games')).toBeUndefined();
      expect(names()).toEqual([second.name]);

      asAdmin();
      await settle();
      session.set({ status: 'signedOut' });
      await settle();
      held[0]([first]);
      await settle();

      expect(names()).toEqual([second.name]);

      // Another admin account starts with its own read, without the list of the one before.
      asAdmin();
      await settle();
      held[1]([first]);
      await settle();
      expect(names()).toEqual([first.name]);

      asAdmin('admin-2');
      await settle();
      expect(names()).toEqual([]);
      expect(hidden).toHaveBeenCalledTimes(3);
    });
  });
});
