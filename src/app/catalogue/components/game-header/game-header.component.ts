import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Game } from '../../model/game';

/** The head of the page of a game. */
@Component({
  selector: 'app-game-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
})
export class GameHeaderComponent {
  readonly game = input.required<Game>();
}
