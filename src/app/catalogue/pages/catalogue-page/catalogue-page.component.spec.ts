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
});
