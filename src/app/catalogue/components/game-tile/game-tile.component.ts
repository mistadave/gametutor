import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Game } from '../../model/game';

@Component({
  selector: 'app-game-tile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
})
export class GameTileComponent {
  readonly game = input.required<Game>();
}
