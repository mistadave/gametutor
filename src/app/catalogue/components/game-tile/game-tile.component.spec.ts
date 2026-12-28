import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { Constants } from '@core/database.types';
import { ICONS } from '@shared/ui/icon/icons';

import { EXAMPLE_GAMES } from '../../data/games.testing';
import { Game, Genre } from '../../model/game';
import { genreInfo, genreLabels, GENRES } from '../../model/genres';
import { platformInfos, PLATFORMS } from '../../model/platforms';
import { GameTileComponent } from './game-tile.component';

function example(slug: string): Game {
  return EXAMPLE_GAMES.find((game) => game.slug === slug) as Game;
}

describe('genres', () => {
  it('describes every genre of the database, in the same order', () => {
    expect(GENRES.map((genre) => genre.value)).toEqual([...Constants.public.Enums.genre]);
    for (const genre of GENRES) {
      expect(genre.color).toBe(`var(--genre-${genre.value})`);
      expect(genre.label).not.toBe('');
    }
  });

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

  it('names no genre twice', () => {
    const game = { ...example('celeste'), extraGenres: ['platformer', 'x', 'y', 'action'] as Genre[] };

    expect(genreLabels(game)).toBe('Platformer, Action, Other');
  });
});

describe('platforms', () => {
  it('describes every platform of the database, in the same order', () => {
    expect(PLATFORMS.map((platform) => platform.value)).toEqual([...Constants.public.Enums.platform]);
    expect(PLATFORMS.map((platform) => platform.label)).toEqual(['PC', 'PlayStation', 'Xbox', 'Nintendo', 'Mobile']);
  });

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

  /** A colour as the browser reports it, from the design token that names it. */
  function token(name: string): string {
    const probe = document.body.appendChild(document.createElement('span'));
    probe.style.color = `var(${name})`;
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }

  /** The symbol and the genre names of the band. */
  function band(tile: HTMLElement) {
    const content = tile.querySelector('[tileBand]') as HTMLElement | null;
    return {
      text: content?.textContent?.trim(),
      paths: [...(content?.querySelectorAll('svg path') ?? [])].map((path) => path.getAttribute('d')),
      size: content?.querySelector('svg')?.getAttribute('width'),
      background: content && getComputedStyle(content.parentElement as HTMLElement).backgroundColor,
      color: content && getComputedStyle(content).color,
    };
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

  it('tells the game page that the visitor came from the catalogue', () => {
    const tile = render(example('celeste'));
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);

    tile.querySelector('a')?.click();

    expect(navigate.calls.mostRecent()?.args[1]?.state).toEqual({ fromCatalogue: true });
  });

  it('shows colour, symbol and names of the genres in the band', () => {
    const shown = band(render(example('baldurs-gate-3')));

    expect(shown.text).toBe('RPG, Strategy');
    expect(shown.paths).toEqual([...ICONS.sword]);
    expect(shown.size).toBe('48');
    expect(shown.background).toBe(token('--genre-rpg'));
    expect(shown.color).toBe(token('--color-on-accent'));
  });

  it('lists the extra genres in the fixed order, whatever order the data has', () => {
    expect(band(render(example('the-legend-of-zelda-breath-of-the-wild'))).text).toBe('Adventure, Action, RPG');
  });

  it('shows a genre it does not know as Other', () => {
    const shown = band(render({ ...example('celeste'), mainGenre: 'visual-novel' as Genre }));

    expect(shown.text).toBe('Other');
    expect(shown.paths).toEqual([...ICONS.gamepad]);
    expect(shown.background).toBe(token('--genre-other'));
  });

  it('shows markup in a name as text', () => {
    const tile = render({ ...example('celeste'), name: '<b>Celeste</b>' });

    expect(tile.querySelector('h2')?.textContent).toBe('<b>Celeste</b>');
    expect(tile.querySelector('b')).toBeNull();
  });

  /** The texts of the tags of a tile. */
  function tags(tile: HTMLElement): (string | null)[] {
    return [...tile.querySelectorAll('app-tag')].map((tag) => tag.textContent);
  }

  it('names the platforms in the fixed order, whatever order the data has', () => {
    const platforms: Game['platforms'] = ['mobile', 'nintendo', 'xbox', 'playstation', 'pc'];
    const tile = render({ ...example('celeste'), platforms });

    expect(tags(tile)).toEqual(['PC', 'PlayStation', 'Xbox', 'Nintendo', 'Mobile']);
  });

  it('has no tag row for a game without platforms', () => {
    const tile = render(example('mystery-game'));

    expect(tile.querySelector('h2')?.textContent).toBe('Mystery Game');
    expect(tile.querySelector('ul')).toBeNull();
    expect(tags(tile)).toEqual([]);
  });

  it('leaves out a platform it does not know', () => {
    const tile = render({ ...example('celeste'), platforms: ['amiga', 'pc'] as Game['platforms'] });

    expect(tags(tile)).toEqual(['PC']);
  });

  it('shows the platforms as plain text that cannot be focused', () => {
    const tile = render(example('baldurs-gate-3'));

    expect(tags(tile)).toEqual(['PC', 'PlayStation', 'Xbox']);
    expect(tile.querySelectorAll('a a, a button, a input, [tabindex]').length).toBe(0);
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

  it('says nothing without a number, and stays as high', () => {
    const tile = render(example('celeste'));
    document.body.appendChild(tile);
    const height = () => tile.querySelector('a')!.getBoundingClientRect().height;
    const unknown = height();

    expect(count(tile).textContent?.trim()).toBe('');
    fixture.componentRef.setInput('linkCount', 0);
    fixture.detectChanges();

    expect(count(tile).textContent?.trim()).toBe('No links yet');
    expect(height()).toBe(unknown);
    tile.remove();
  });

  for (const [slug, last] of [
    ['celeste', 'ul'],
    ['mystery-game', '.count'],
  ]) {
    it(`keeps the number above the tags on the bottom edge of the tile of ${slug}`, () => {
      const tile = render(example(slug), 3);
      document.body.appendChild(tile);
      // Higher than its content, as in a row with a taller tile.
      tile.style.height = '600px';
      const bottom = (selector: string) => tile.querySelector(selector)!.getBoundingClientRect().bottom;

      // The body padding of 16px and the border of 2px.
      expect(Math.round(bottom('a') - bottom(last))).toBe(18);
      expect(bottom('.count')).toBeLessThanOrEqual(tile.querySelector('ul')?.getBoundingClientRect().top ?? 600 + bottom('a'));
      expect(count(tile).getBoundingClientRect().top - tile.querySelector('h2')!.getBoundingClientRect().bottom)
        .toBeGreaterThan(200);
      tile.remove();
    });
  }

  it('wraps a very long word inside the tile, without cutting it', () => {
    const platforms: Game['platforms'] = ['pc', 'playstation', 'xbox', 'nintendo', 'mobile'];
    const host = render({ ...example('celeste'), name: 'W'.repeat(200), platforms }, 1234);
    document.body.appendChild(host);
    host.style.width = '256px';
    const link = host.querySelector('a');
    const name = host.querySelector('h2');

    expect(name).not.toBeNull();
    expect(link?.getBoundingClientRect().width).toBe(256);
    expect(name!.scrollWidth).toBeLessThanOrEqual(name!.clientWidth);
    // Neither the number nor a tag sticks out of the tile.
    expect(link!.scrollWidth).toBeLessThanOrEqual(link!.clientWidth);
    // Nothing hides what does not fit: no hidden overflow and no line clamp.
    const style = getComputedStyle(name!);
    expect(style.overflow).toBe('visible');
    expect(style.getPropertyValue('-webkit-line-clamp')).toBe('none');
    expect(name!.clientHeight).toBeGreaterThan(100);
    host.remove();
  });
});
