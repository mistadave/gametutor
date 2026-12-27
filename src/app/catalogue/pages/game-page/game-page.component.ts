import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';

import { GameStore } from '../../data/game.store';

@Component({
  selector: 'app-game-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (games.isLoading()) {
      <p>Loading game…</p>
    } @else if (games.error()) {
      <p>This game can't be loaded</p>
    } @else if (game(); as found) {
      <h1>{{ found.name }}</h1>
    } @else {
      <p>Game not found</p>
    }
  `,
})
export class GamePageComponent {
  protected readonly games = inject(GameStore).games;
  private readonly params = toSignal(inject(ActivatedRoute).paramMap, { requireSync: true });

  // The slug is only compared with the loaded games. It never reaches a query or the page.
  protected readonly game = computed(() => {
    const slug = this.params().get('slug');
    return this.games.value()?.find((game) => game.slug === slug);
  });
}
