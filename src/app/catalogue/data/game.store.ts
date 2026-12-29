import { inject, Injectable, resource, signal } from '@angular/core';

import { GamesApi } from './games.api';

/** The games, loaded once and shared by all pages. */
@Injectable({ providedIn: 'root' })
export class GameStore {
  private readonly api = inject(GamesApi);

  private readonly version = signal(0);

  readonly games = resource({
    params: () => this.version(),
    loader: ({ abortSignal }) => this.api.listGames(abortSignal),
  });

  refresh(): void {
    this.version.update((version) => version + 1);
  }
}
