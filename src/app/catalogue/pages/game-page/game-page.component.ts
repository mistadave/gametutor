import { Location } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { withAppName } from '@core/title.strategy';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { IconComponent } from '@shared/ui/icon/icon.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { GameHeaderComponent } from '../../components/game-header/game-header.component';
import { GameStore } from '../../data/game.store';
import { TutorialsSectionComponent } from '../../../links';

@Component({
  selector: 'app-game-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    GameHeaderComponent,
    IconComponent,
    RouterLink,
    StatusMessageComponent,
    TutorialsSectionComponent,
  ],
  templateUrl: './game-page.component.html',
  styleUrl: './game-page.component.scss',
})
export class GamePageComponent {
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  protected readonly games = inject(GameStore).games;
  private readonly params = toSignal(inject(ActivatedRoute).paramMap, { requireSync: true });
  /** The button "Back to games", or the link of the same name if there is no such game. */
  private readonly wayBack = viewChild<string, ElementRef<HTMLElement>>('wayBack', {
    read: ElementRef,
  });
  private reloaded = false;

  /**
   * The game of the address; null if the loaded games have none, undefined while there are no games.
   * The slug is only compared with the loaded games. It never reaches a query or the page.
   */
  protected readonly game = computed(() => {
    // Asked first: the value of a failed load cannot be read.
    if (!this.games.hasValue()) {
      return undefined;
    }
    const slug = this.params().get('slug');
    return this.games.value().find((game) => game.slug === slug) ?? null;
  });

  constructor() {
    // A reload can end in "Game not found": the focused button then gives way to the link.
    afterRenderEffect(() => {
      const wayBack = this.wayBack()?.nativeElement;
      if (this.reloaded && document.activeElement === document.body) {
        wayBack?.focus({ preventScroll: true });
      }
    });
    const title = inject(Title);
    // The route has no title of its own: only the page knows the name.
    effect(() => {
      const game = this.game();
      title.setTitle(withAppName(game === null ? 'Game not found' : (game?.name ?? 'Game')));
    });
    // The visitor reads a fixed text; what really went wrong is for the console.
    effect(() => {
      const error = this.games.error();
      if (error) {
        console.error(error);
      }
    });
  }

  protected reload(): void {
    // The pressed button disappears with the error box. The way back stays.
    this.reloaded = true;
    this.wayBack()?.nativeElement.focus({ preventScroll: true });
    this.games.reload();
  }

  protected back(): void {
    // A tile marks its navigation. Going back then restores search, filters and scroll position.
    const state = this.location.getState() as { fromCatalogue?: boolean } | null;
    if (state?.fromCatalogue) {
      this.location.back();
    } else {
      void this.router.navigateByUrl('/games');
    }
  }
}
