import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { ButtonComponent } from '@shared/ui/button/button.component';
import { IconComponent } from '@shared/ui/icon/icon.component';
import { TagComponent } from '@shared/ui/tag/tag.component';
import { TileFrameComponent } from '@shared/ui/tile-frame/tile-frame.component';

import { Game } from '../../model/game';
import { genreInfo, genreLabels } from '../../model/genres';
import { platformInfos } from '../../model/platforms';

/** The head of the page of a game: the look of its tile, over the full width. */
@Component({
  selector: 'app-game-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, IconComponent, TagComponent, TileFrameComponent],
  templateUrl: './game-header.component.html',
  styleUrl: './game-header.component.scss',
})
export class GameHeaderComponent {
  readonly game = input.required<Game>();

  protected readonly genre = computed(() => genreInfo(this.game().mainGenre));
  protected readonly genres = computed(() => genreLabels(this.game()));
  protected readonly platforms = computed(() => platformInfos(this.game()));

  /** Fixed base and identifier only (D-08). Games from another game list have no such entry. */
  protected readonly wikidataUrl = computed(() => {
    const { provider, providerId } = this.game();
    return provider === 'wikidata' ? `https://www.wikidata.org/wiki/${encodeURIComponent(providerId)}` : null;
  });
}
