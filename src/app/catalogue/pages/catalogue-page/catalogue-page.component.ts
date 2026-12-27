import { ChangeDetectionStrategy, Component, inject, resource } from '@angular/core';

import { GamesApi } from '../../data/games.api';

@Component({
  selector: 'app-catalogue-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Games</h1>
    @if (games.isLoading()) {
      <p>Loading games…</p>
    } @else if (games.error()) {
      <p>Games can't be loaded</p>
    } @else {
      <ul>
        @for (game of games.value(); track game.slug) {
          <li>{{ game.name }}</li>
        }
      </ul>
    }
  `,
})
export class CataloguePageComponent {
  private readonly api = inject(GamesApi);

  protected readonly games = resource({
    loader: ({ abortSignal }) => this.api.listGames(abortSignal),
  });
}
