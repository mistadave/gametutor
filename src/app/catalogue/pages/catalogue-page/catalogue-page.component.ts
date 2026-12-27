import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { GameStore } from '../../data/game.store';

@Component({
  selector: 'app-catalogue-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <h1>Games</h1>
    @if (games.isLoading()) {
      <p>Loading games…</p>
    } @else if (games.error()) {
      <p>Games can't be loaded</p>
    } @else {
      <ul>
        @for (game of games.value(); track game.slug) {
          <li><a [routerLink]="['/games', game.slug]">{{ game.name }}</a></li>
        }
      </ul>
    }
  `,
})
export class CataloguePageComponent {
  protected readonly games = inject(GameStore).games;
}
