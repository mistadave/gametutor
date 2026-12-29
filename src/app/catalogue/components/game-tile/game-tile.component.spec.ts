import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { EXAMPLE_GAMES } from '../../data/games.testing';
import { Game } from '../../model/game';
import { genreInfo, genreLabels } from '../../model/genres';
import { platformInfos } from '../../model/platforms';
import { GameTileComponent } from './game-tile.component';

function example(slug: string): Game {
  return EXAMPLE_GAMES.find((game) => game.slug === slug) as Game;
}

describe('genres', () => {
  it('gives a genre it does not know the label, colour and symbol of Other', () => {
    expect(genreInfo('visual-novel')).toEqual({
      value: 'other',
      label: 'Other',
      color: 'var(--genre-other)',
      icon: 'gamepad',
    });
  });

  it('names the main genre first, then the extra genres in the fixed order', () => {
    expect(genreLabels(example('baldurs-gate-3'))).toBe('RPG, Strategy');
    expect(genreLabels(example('the-legend-of-zelda-breath-of-the-wild'))).toBe('Adventure, Action, RPG');
    expect(genreLabels(example('celeste'))).toBe('Platformer');
  });
});

describe('platforms', () => {
  it('gives the platforms of a game in the fixed order and leaves unknown values out', () => {
    const platforms = ['mobile', 'amiga', 'xbox', 'pc'] as Game['platforms'];

    expect(platformInfos({ ...example('celeste'), platforms }).map((platform) => platform.label)).toEqual([
      'PC',
      'Xbox',
      'Mobile',
    ]);
  });
});

describe('GameTileComponent', () => {
  let fixture: ComponentFixture<GameTileComponent>;

  function render(game: Game, linkCount?: number): HTMLElement {
    fixture = TestBed.createComponent(GameTileComponent);
    fixture.componentRef.setInput('game', game);
    fixture.componentRef.setInput('linkCount', linkCount);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('is one link to the page of the game, with the full name as heading', () => {
    const tile = render(example('the-legend-of-zelda-breath-of-the-wild'));
    const links = tile.querySelectorAll('a');

    expect(links.length).toBe(1);
    expect(links[0]?.getAttribute('href')).toBe('/games/the-legend-of-zelda-breath-of-the-wild');
    expect(links[0]?.querySelector('h2')?.textContent).toBe('The Legend of Zelda: Breath of the Wild');
  });

  /** The line with the number of links. */
  function count(tile: HTMLElement) {
    return tile.querySelector('a .count') as HTMLElement;
  }

  for (const [number, text] of [
    [0, 'No links yet'],
    [1, '1 link'],
    [12, '12 links'],
    [1234, '1234 links'],
  ] as const) {
    it(`says "${text}" for ${number}, as part of the name of the link`, () => {
      const line = count(render(example('celeste'), number));

      expect(line.textContent?.trim()).toBe(text);
      expect(line.closest('[aria-hidden]')).toBeNull();
    });
  }
});
