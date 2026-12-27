import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { CATALOGUE_ROUTES } from '../..';
import { GamesApi } from '../../data/games.api';
import { FakeGamesApi } from '../../data/games.testing';

describe('GamePageComponent', () => {
  let api: FakeGamesApi;

  beforeEach(() => {
    api = new FakeGamesApi();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'games', children: CATALOGUE_ROUTES }]),
        { provide: GamesApi, useValue: api },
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

  function text(harness: RouterTestingHarness) {
    return harness.routeNativeElement?.textContent?.trim();
  }

  it('shows the game of a direct address', async () => {
    const harness = await open('/games/celeste');

    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Celeste');
  });

  it('shows the header of the game, then its tutorials', async () => {
    const page = (await open('/games/baldurs-gate-3')).routeNativeElement as HTMLElement;
    const headings = [...page.querySelectorAll('h1, h2, h3')].map((h) => `${h.tagName} ${h.textContent}`);

    expect(headings).toEqual(["H1 Baldur's Gate 3", 'H2 Tutorials', 'H3 No tutorials yet']);
    expect(page.querySelector('app-game-header h1')).not.toBeNull();
  });

  it('says plainly that there are no tutorials, and shows no invented links or numbers', async () => {
    const page = (await open('/games/baldurs-gate-3')).routeNativeElement as HTMLElement;
    const box = page.querySelector('app-status-message');

    expect(box?.getAttribute('role')).toBe('status');
    expect(box?.querySelector('p')?.textContent).toBe('Adding tutorial links is not available yet.');
    // The Wikidata entry of the header is the only link on the page.
    expect(page.querySelectorAll('a').length).toBe(1);
    expect(page.querySelectorAll('section a, section button, section li').length).toBe(0);
  });

  it('opens from the list without asking for the games again', async () => {
    const harness = await open('/games');

    harness.routeNativeElement?.querySelector<HTMLAnchorElement>('a[href="/games/celeste"]')?.click();
    await settle(harness);

    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Celeste');
    expect(api.calls).toBe(1);
  });

  it('matches the address exactly', async () => {
    const harness = await open('/games/Celeste');

    expect(text(harness)).toBe('Game not found');
  });

  it('says so while the games are loading', async () => {
    api.wait();

    // No whenStable here: the load never ends.
    const harness = await RouterTestingHarness.create('/games/celeste');

    expect(text(harness)).toBe('Loading game…');
  });

  it('says so when the games cannot be loaded', async () => {
    api.fail();

    const harness = await open('/games/celeste');

    expect(text(harness)).toBe("This game can't be loaded");
  });
});
