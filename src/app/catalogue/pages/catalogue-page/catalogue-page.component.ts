import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';

import { ButtonComponent } from '@shared/ui/button/button.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { GameTileComponent } from '../../components/game-tile/game-tile.component';
import { GameStore } from '../../data/game.store';

@Component({
  selector: 'app-catalogue-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, GameTileComponent, StatusMessageComponent],
  templateUrl: './catalogue-page.component.html',
  styleUrl: './catalogue-page.component.scss',
})
export class CataloguePageComponent {
  protected readonly games = inject(GameStore).games;

  constructor() {
    // The visitor reads a fixed text; what really went wrong is for the console.
    effect(() => {
      const error = this.games.error();
      if (error) {
        console.error(error);
      }
    });
  }
}
