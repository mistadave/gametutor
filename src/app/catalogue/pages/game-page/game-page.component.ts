import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';

import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { GameHeaderComponent } from '../../components/game-header/game-header.component';
import { GameStore } from '../../data/game.store';

@Component({
  selector: 'app-game-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [GameHeaderComponent, StatusMessageComponent],
  templateUrl: './game-page.component.html',
  styleUrl: './game-page.component.scss',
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
