import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ICONS } from '@shared/ui/icon/icons';

import { EXAMPLE_GAMES } from '../../data/games.testing';
import { Game } from '../../model/game';
import { GameHeaderComponent } from './game-header.component';

function example(slug: string): Game {
  return EXAMPLE_GAMES.find((game) => game.slug === slug) as Game;
}

describe('GameHeaderComponent', () => {
  let fixture: ComponentFixture<GameHeaderComponent>;

  function render(game: Game): HTMLElement {
    fixture = TestBed.createComponent(GameHeaderComponent);
    fixture.componentRef.setInput('game', game);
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

  /** The symbols of an element, as their path data. */
  function paths(element: Element | null): (string | null)[] {
    return [...(element?.querySelectorAll('svg path') ?? [])].map((path) => path.getAttribute('d'));
  }

  function tags(header: HTMLElement): (string | null)[] {
    return [...header.querySelectorAll('app-tag')].map((tag) => tag.textContent);
  }

  it('shows the name as the only main heading', () => {
    const header = render(example('the-legend-of-zelda-breath-of-the-wild'));
    const headings = header.querySelectorAll('h1, h2, h3');

    expect(headings.length).toBe(1);
    expect(headings[0]?.tagName).toBe('H1');
    expect(headings[0]?.textContent).toBe('The Legend of Zelda: Breath of the Wild');
  });

  it('shows colour, symbol and names of the genres in the band, as the tile does', () => {
    const header = render(example('baldurs-gate-3'));
    const band = header.querySelector('[tileBand]') as HTMLElement | null;

    expect(band?.textContent?.trim()).toBe('RPG, Strategy');
    expect(paths(band)).toEqual([...ICONS.sword]);
    expect(band?.querySelector('svg')?.getAttribute('width')).toBe('48');
    expect(band && getComputedStyle(band.parentElement as HTMLElement).backgroundColor).toBe(token('--genre-rpg'));
    expect(band && getComputedStyle(band).color).toBe(token('--color-on-accent'));
  });

  it('names the platforms as tags in the fixed order', () => {
    const header = render({ ...example('celeste'), platforms: ['nintendo', 'pc'] });

    expect(tags(header)).toEqual(['PC', 'Nintendo']);
  });

  it('has no tag row for a game without platforms', () => {
    const header = render(example('mystery-game'));

    expect(header.querySelector('h1')?.textContent).toBe('Mystery Game');
    expect(header.querySelector('ul')).toBeNull();
  });

  it('leads to the Wikidata entry of the game in a new tab', () => {
    const header = render(example('baldurs-gate-3'));
    const link = header.querySelector('a');
    const address = new URL(link?.getAttribute('href') ?? 'about:blank');

    expect(address.origin).toBe('https://www.wikidata.org');
    expect(address.pathname).toBe('/wiki/Q64441774');
    expect(link?.getAttribute('target')).toBe('_blank');
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('says in the name of the link that a new tab opens, and marks it as a secondary button', () => {
    const link = render(example('baldurs-gate-3')).querySelector('a');

    expect(link?.textContent?.replace(/\s+/g, ' ').trim()).toBe('View on Wikidata (opens in new tab)');
    expect(paths(link)).toEqual([...ICONS['external-link']]);
    expect(link?.hasAttribute('appbutton')).toBeTrue();
    expect(link?.classList).not.toContain('primary');
  });

  it('has no Wikidata link for a game from another game list', () => {
    const header = render(example('celeste'));

    expect(header.querySelector('h1')?.textContent).toBe('Celeste');
    expect(header.querySelector('a')).toBeNull();
    expect(header.textContent).not.toContain('Wikidata');
  });

  it('shows markup in a name as text', () => {
    const header = render({ ...example('celeste'), name: '<b>Celeste</b>' });

    expect(header.querySelector('h1')?.textContent).toBe('<b>Celeste</b>');
    expect(header.querySelector('b')).toBeNull();
  });

  // 288px is the content width of a 320px screen.
  for (const name of ['The Legend of Zelda: Breath of the Wild', 'W'.repeat(200)]) {
    it(`wraps the name "${name.slice(0, 12)}…" inside the header at 320px, without cutting it`, () => {
      const host = render({ ...example('celeste'), name });
      document.body.appendChild(host);
      host.style.display = 'block';
      host.style.width = '288px';
      const heading = host.querySelector('h1');

      expect(heading).not.toBeNull();
      expect(host.scrollWidth).toBeLessThanOrEqual(288);
      expect(heading!.scrollWidth).toBeLessThanOrEqual(heading!.clientWidth);
      expect(getComputedStyle(heading!).overflow).toBe('visible');
      expect(heading!.clientHeight).toBeGreaterThan(90);
      host.remove();
    });
  }
});
