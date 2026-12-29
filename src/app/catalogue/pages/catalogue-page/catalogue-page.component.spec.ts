import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { LinksApi } from '../../../links';
import { GamesApi } from '../../data/games.api';
import { EXAMPLE_GAMES, FakeGamesApi } from '../../data/games.testing';
import type { Game } from '../../model/game';
import { CataloguePageComponent } from './catalogue-page.component';

describe('CataloguePageComponent', () => {
  let api: FakeGamesApi;
  let linkCounts: jasmine.Spy<(abortSignal: AbortSignal) => Promise<ReadonlyMap<string, number>>>;
  let rankings: jasmine.Spy;

  beforeEach(() => {
    api = new FakeGamesApi();
    linkCounts = jasmine.createSpy('linkCounts').and.resolveTo(new Map());
    rankings = jasmine.createSpy('gameRankings').and.resolveTo(new Map());
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'games', component: CataloguePageComponent }]),
        { provide: GamesApi, useValue: api },
        { provide: LinksApi, useValue: { linkCounts, gameRankings: rankings } },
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

  it('lays the tiles out in a grid with a gap wider than the hover shadow', async () => {
    const page = await render();
    document.body.appendChild(page);
    const list = page.querySelector('ul') as HTMLElement;
    const style = getComputedStyle(list);

    expect(style.display).toBe('grid');
    expect(style.columnGap).toBe('24px');
    expect(style.rowGap).toBe('24px');
    expect(style.listStyleType).toBe('none');
    page.remove();
  });

  it('gives a single tile the width of one column', async () => {
    api.answer(EXAMPLE_GAMES.slice(0, 1));
    const page = await render();
    document.body.appendChild(page);
    page.style.display = 'block';
    page.style.width = '900px';

    // Three columns of at least 256px fit into 900px, with two gaps of 24px.
    expect(page.querySelector('li')?.getBoundingClientRect().width).toBeCloseTo(284, 0);
    page.remove();
  });

  it('stretches the tiles of one row to the same height', async () => {
    const page = await render();
    document.body.appendChild(page);
    page.style.display = 'block';
    page.style.width = '2400px';
    const heights = [...page.querySelectorAll('li a')].map((a) => a.getBoundingClientRect().height);

    expect(heights.length).toBe(EXAMPLE_GAMES.length);
    expect(new Set(heights).size).toBe(1);
    page.remove();
  });

  it('keeps the tags of every tile on its bottom edge', async () => {
    const page = await render();
    document.body.appendChild(page);
    page.style.display = 'block';
    page.style.width = '2400px';
    const gaps = [...page.querySelectorAll('li a')]
      .filter((tile) => tile.querySelector('app-tag'))
      .map((tile) => tile.getBoundingClientRect().bottom - tile.querySelector('ul')!.getBoundingClientRect().bottom);

    expect(gaps.length).toBeGreaterThan(1);
    // The body padding of 16px and the border of 2px.
    expect(new Set(gaps.map(Math.round))).toEqual(new Set([18]));
    page.remove();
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

    it('stays usable without the numbers, and writes the problem to the console', async () => {
      const log = spyOn(console, 'error');
      linkCounts.and.rejectWith(new Error('unreachable'));
      const { page, settle, numbers } = open();
      await settle();

      expect(numbers()).toEqual(unknown);
      expect(page.textContent).not.toContain('No links yet');
      expect(page.querySelector('app-status-message')).toBeNull();
      expect(page.querySelectorAll('li a').length).toBe(EXAMPLE_GAMES.length);
      expect(log).toHaveBeenCalledWith(jasmine.objectContaining({ message: 'unreachable' }));
    });

    it('asks once on the first opening, and on the next one again, showing the old numbers meanwhile', async () => {
      linkCounts.and.resolveTo(new Map([['celeste', 1]]));
      const first = open();
      await first.settle();
      expect(linkCounts).toHaveBeenCalledTimes(1);
      first.fixture.destroy();
      const held = hold();

      const second = open();
      await second.settle();

      expect(linkCounts).toHaveBeenCalledTimes(2);
      expect(second.numbers()[1]).toBe('1 link');
      expect(second.page.querySelector('app-status-message')).toBeNull();

      held[0]({ celeste: 2 });
      await second.settle();

      expect(second.numbers()[1]).toBe('2 links');
    });

    it('asks again with "Reload games"', async () => {
      spyOn(console, 'error');
      api.fail();
      const { page, settle } = open();
      await settle();
      api.answer(EXAMPLE_GAMES);

      page.querySelector('button')?.click();
      await settle();

      expect(linkCounts).toHaveBeenCalledTimes(2);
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

    it('says that the games are loading, then shows the tiles', async () => {
      const { page, settle } = open();

      expect(message(page)?.getAttribute('role')).toBe('status');
      expect(message(page)?.textContent?.trim()).toBe('Loading games…');
      expect(page.querySelector('app-game-tile')).toBeNull();

      await settle();

      expect(message(page)).toBeNull();
      expect(page.querySelectorAll('app-game-tile').length).toBe(EXAMPLE_GAMES.length);
    });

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

    it('writes the technical error to the console and not onto the page', async () => {
      const log = spyOn(console, 'error');
      const error = new Error('relation public.games does not exist');
      api.fail(error);
      const { page, settle } = open();
      await settle();

      expect(log).toHaveBeenCalledWith(error);
      expect(page.textContent).not.toContain('public.games');
    });

    it('shows the loading message again after Reload games, then the tiles', async () => {
      spyOn(console, 'error');
      api.fail();
      const { fixture, page, settle } = open();
      await settle();

      api.answer(EXAMPLE_GAMES);
      page.querySelector('button')?.click();
      fixture.detectChanges();

      expect(message(page)?.textContent?.trim()).toBe('Loading games…');
      expect(page.querySelector('button')).toBeNull();

      await settle();

      expect(message(page)).toBeNull();
      expect(page.querySelectorAll('app-game-tile').length).toBe(EXAMPLE_GAMES.length);
      expect(api.calls).toBe(2);
    });

    it('moves the focus to the heading when Reload games takes its own button away', async () => {
      spyOn(console, 'error');
      api.fail();
      const { fixture, page, settle } = open();
      await settle();
      const button = page.querySelector('button') as HTMLButtonElement;
      button.focus();

      api.answer(EXAMPLE_GAMES);
      button.click();
      fixture.detectChanges();

      expect(document.activeElement).toBe(page.querySelector('h1'));

      await settle();

      expect(document.activeElement).toBe(page.querySelector('h1'));
    });
  });

  describe('search and address', () => {
    /** Fifteen games, three of them with "ring" in the name. */
    const FIFTEEN: Game[] = Array.from({ length: 15 }, (_, i) => ({
      ...EXAMPLE_GAMES[2],
      slug: `game-${i}`,
      name: i < 3 ? `Ring ${i}` : `Game ${i}`,
    }));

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

    it('offers a labelled search field with the search symbol once the games are there', async () => {
      const { page, input } = await visit();

      expect(page.querySelector('label')?.textContent?.trim()).toBe('Search games');
      expect(input().type).toBe('search');
      expect(input().placeholder).toBe('Game name');
      expect(input().value).toBe('');
      expect(page.querySelector('app-input-field app-icon')).not.toBeNull();
    });

    it('offers no search while there is nothing to search', async () => {
      api.answer([]);
      const { page } = await visit('/games?q=zelda');

      expect(page.querySelector('input')).toBeNull();
      expect(page.querySelector('[aria-live]')).toBeNull();
      expect(page.querySelector('app-status-message h2')?.textContent).toBe('No games yet');
    });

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

    it('removes q from the address when the field is emptied', async () => {
      const { router, type, names } = await visit('/games?q=doo');

      await type('');

      expect(router.url).toBe('/games');
      expect(names().length).toBe(EXAMPLE_GAMES.length);
    });

    it('keeps the spaces of what is typed', async () => {
      const { type, input, query } = await visit();

      await type('age of ');

      expect(query()['q']).toBe('age of ');
      expect(input().value).toBe('age of ');
    });

    it('shows the text and the matching tiles of a shared address', async () => {
      const { input, names } = await visit('/games?q=zelda');

      expect(input().value).toBe('zelda');
      expect(names()).toEqual(['The Legend of Zelda: Breath of the Wild']);
    });

    it('shows a search text from the address only as text', async () => {
      const text = '<img src=x>';
      const { page, input } = await visit(`/games?q=${encodeURIComponent(text)}`);

      expect(input().value).toBe(text);
      expect(page.querySelector('img')).toBeNull();
    });

    it('leaves the focus in the search field while typing', async () => {
      const { input, type } = await visit();
      input().focus();

      await type('d');
      await type('do');

      expect(document.activeElement).toBe(input());
    });

    it('counts the games, and says of how many while something is active', async () => {
      api.answer(FIFTEEN);
      const { type, count, clearButtons } = await visit();

      expect(count()).toBe('15 games');
      expect(clearButtons().length).toBe(0);
      await type('   ');
      expect(count()).toBe('15 games');
      expect(clearButtons().length).toBe(0);
      await type('ring');
      expect(count()).toBe('3 of 15 games');
      expect(clearButtons().length).toBe(1);
      expect(clearButtons()[0].classList).not.toContain('primary');
      await type('game');
      expect(count()).toBe('12 of 15 games');
    });

    it('counts a single game in the singular', async () => {
      api.answer(EXAMPLE_GAMES.slice(0, 1));
      const { count } = await visit();

      expect(count()).toBe('1 game');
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

    it('moves the focus to the search field when Clear filters takes its own button away', async () => {
      const { input, clearButtons, settle } = await visit('/games?q=doo');
      clearButtons()[0].focus();

      clearButtons()[0].click();
      await settle();

      expect(document.activeElement).toBe(input());
      expect(input().value).toBe('');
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

    it('places the groups Genre and Platform between search field and result line', async () => {
      const { page } = await visit();
      const parts = [...page.querySelectorAll('app-input-field, [role="group"], [aria-live="polite"]')].map(
        (part) => part.getAttribute('aria-labelledby') ?? part.tagName.toLowerCase(),
      );
      const names = [...page.querySelectorAll('[role="group"]')].map((g) =>
        document.getElementById(g.getAttribute('aria-labelledby')!)?.textContent?.trim(),
      );

      expect(names).toEqual(['Genre', 'Platform']);
      expect(parts.length).toBe(4);
      expect(parts[0]).toBe('app-input-field');
      expect(parts[3]).toBe('p');
    });

    it('offers only the values of the games, in the fixed order', async () => {
      const { offered, group } = await visit();

      expect(offered('Genre')).toEqual([
        'Action',
        'Adventure',
        'Platformer',
        'RPG',
        'Shooter',
        'Strategy',
        'Other',
      ]);
      expect(offered('Platform')).toEqual(['PC', 'PlayStation', 'Xbox', 'Nintendo', 'Mobile']);
      expect(group('Genre')!.querySelectorAll('button app-icon').length).toBe(7);
      expect(group('Platform')!.querySelector('app-icon')).toBeNull();
    });

    it('also offers what the address selects although no game has it', async () => {
      const { offered, pressed, page } = await visit('/games?genre=puzzle');

      expect(offered('Genre')).toContain('Puzzle');
      expect(pressed()).toEqual(['Puzzle']);
      expect(page.querySelector('app-status-message h2')?.textContent).toBe('No games found');
    });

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

    it('finds a game through its extra genre', async () => {
      const { press, slugs } = await visit();

      await press('Strategy');

      expect(slugs()).toEqual(['baldurs-gate-3']);
    });

    it('releases a button on the second press and removes its parameter', async () => {
      const { press, pressed, slugs, router } = await visit();

      await press('PC');
      await press('PC');

      expect(pressed()).toEqual([]);
      expect(router.url).toBe('/games');
      expect(slugs().length).toBe(EXAMPLE_GAMES.length);
    });

    it('changes the address without a history entry, without scrolling and without moving the focus', async () => {
      const { button, press, router } = await visit();
      const navigate = spyOn(router, 'navigate').and.callThrough();
      const rpg = button('RPG');
      rpg.focus();

      await press('RPG');

      expect(navigate.calls.mostRecent().args[1]).toEqual(
        jasmine.objectContaining({ replaceUrl: true, scroll: 'manual' }),
      );
      expect(document.activeElement).toBe(rpg);
    });

    for (const [url, name] of [
      ['/games?genre=puzzle', 'Puzzle'],
      ['/games?platform=mobile', 'Mobile'],
    ]) {
      it(`moves the focus to the search field when releasing "${name}" takes its button away`, async () => {
        // No game is a puzzle, and the only game left has no mobile version.
        api.answer(EXAMPLE_GAMES.slice(0, 1));
        const { button, press, page } = await visit(url);
        button(name).focus();

        await press(name);

        expect(button(name)).toBeUndefined();
        expect(document.activeElement).toBe(page.querySelector('input'));
      });
    }

    it('shows the pressed buttons and tiles of a shared address', async () => {
      const { pressed, slugs } = await visit('/games?genre=rpg&genre=shooter&platform=pc');

      expect(pressed()).toEqual(['RPG', 'Shooter', 'PC']);
      expect(slugs()).toEqual(['baldurs-gate-3', 'doom', 'doom-2016']);
    });

    it('ignores an unknown value in the address', async () => {
      const { pressed, slugs, count, button } = await visit('/games?genre=nonsense');

      expect(pressed()).toEqual([]);
      expect(slugs().length).toBe(EXAMPLE_GAMES.length);
      expect(count()).toBe(`${EXAMPLE_GAMES.length} games`);
      expect(button('Clear filters')).toBeUndefined();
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
});
