import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { GameTileComponent } from '../../components/game-tile/game-tile.component';
import { GameStore } from '../../data/game.store';

@Component({
  selector: 'app-catalogue-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [GameTileComponent],
  templateUrl: './catalogue-page.component.html',
  styleUrl: './catalogue-page.component.scss',
})
export class CataloguePageComponent {
  protected readonly games = inject(GameStore).games;
}
