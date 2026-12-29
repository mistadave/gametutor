import { ComponentFixture, TestBed } from '@angular/core/testing';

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

  it('shows the name as the only main heading', () => {
    const header = render(example('the-legend-of-zelda-breath-of-the-wild'));
    const headings = header.querySelectorAll('h1, h2, h3');

    expect(headings.length).toBe(1);
    expect(headings[0]?.tagName).toBe('H1');
    expect(headings[0]?.textContent).toBe('The Legend of Zelda: Breath of the Wild');
  });

  it('has no Wikidata link for a game from another game list', () => {
    const header = render(example('celeste'));

    expect(header.querySelector('h1')?.textContent).toBe('Celeste');
    expect(header.querySelector('a')).toBeNull();
    expect(header.textContent).not.toContain('Wikidata');
  });
});
