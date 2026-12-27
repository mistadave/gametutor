import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { GamesApi } from '../../data/games.api';
import { EXAMPLE_GAMES, FakeGamesApi } from '../../data/games.testing';
import { CataloguePageComponent } from './catalogue-page.component';

describe('CataloguePageComponent', () => {
  let api: FakeGamesApi;

  beforeEach(() => {
    api = new FakeGamesApi();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: GamesApi, useValue: api }],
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
  });
});
