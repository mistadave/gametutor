import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { IconComponent } from '@shared/ui/icon/icon.component';
import { TagComponent } from '@shared/ui/tag/tag.component';
import { TileFrameComponent } from '@shared/ui/tile-frame/tile-frame.component';

import { Game } from '../../model/game';
import { genreInfo, genreLabels } from '../../model/genres';
import { platformInfos } from '../../model/platforms';

/** A game as a tile. The whole tile leads to the page of the game. */
@Component({
  selector: 'app-game-tile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, RouterLink, TagComponent, TileFrameComponent],
  templateUrl: './game-tile.component.html',
  styleUrl: './game-tile.component.scss',
})
export class GameTileComponent {
  readonly game = input.required<Game>();
  readonly linkCount = input<number>();

  protected readonly genre = computed(() => genreInfo(this.game().mainGenre));
  protected readonly genres = computed(() => genreLabels(this.game()));
  protected readonly platforms = computed(() => platformInfos(this.game()));
  /** Empty while the number is not known: never a wrong zero. */
  protected readonly links = computed(() => {
    const count = this.linkCount();
    if (count === undefined) return '';
    if (count === 0) return 'No links yet';
    return count === 1 ? '1 link' : `${count} links`;
  });
}
