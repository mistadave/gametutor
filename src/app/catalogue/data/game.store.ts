import { inject, Injectable, resource } from '@angular/core';

import { GamesApi } from './games.api';

/** The games, loaded once and shared by all pages. */
@Injectable({ providedIn: 'root' })
export class GameStore {
  private readonly api = inject(GamesApi);

  readonly games = resource({
    loader: ({ abortSignal }) => this.api.listGames(abortSignal),
  });
}
