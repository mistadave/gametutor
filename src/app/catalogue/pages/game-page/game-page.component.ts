import { Location } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  linkedSignal,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { SessionService } from '@core/session.service';
import { withAppName } from '@core/title.strategy';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { DialogComponent } from '@shared/ui/dialog/dialog.component';
import { IconComponent } from '@shared/ui/icon/icon.component';
import { NoticeComponent } from '@shared/ui/notice/notice.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { GameHeaderComponent } from '../../components/game-header/game-header.component';
import { GameStore } from '../../data/game.store';
import { GamesApi, GamesError } from '../../data/games.api';
import { Game } from '../../model/game';
import { TutorialsSectionComponent } from '../../../links';

const NOT_CHANGED = "Game visibility couldn't be changed. Try again.";

/** The game on the page, and whether it is out of the public catalogue. */
interface ShownGame {
  game: Game;
  hidden: boolean;
}

@Component({
  selector: 'app-game-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    DialogComponent,
    GameHeaderComponent,
    IconComponent,
    NoticeComponent,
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
  private readonly api = inject(GamesApi);
  private readonly session = inject(SessionService);
  private readonly store = inject(GameStore);
  protected readonly games = this.store.games;
  private readonly params = toSignal(inject(ActivatedRoute).paramMap, { requireSync: true });
  private readonly slug = computed(() => this.params().get('slug') ?? '');
  /** The button "Back to games", or the link of the same name if there is no such game. */
  private readonly wayBack = viewChild<string, ElementRef<HTMLElement>>('wayBack', {
    read: ElementRef,
  });
  private readonly visibility = viewChild<string, ElementRef<HTMLElement>>('visibility', {
    read: ElementRef,
  });
  private reloaded = false;

  /**
   * The public game of the address; null if the loaded games have none, undefined while there are no games.
   * Only the admin's lookup of a hidden game takes the slug to the database.
   */
  private readonly game = computed(() => {
    // Asked first: the value of a failed load cannot be read.
    if (!this.games.hasValue()) {
      return undefined;
    }
    return this.games.value().find((game) => game.slug === this.slug()) ?? null;
  });

  // Cosmetic only: the database decides who reads and changes hidden games.
  protected readonly adminId = computed(() => {
    const { status, userId } = this.session.state();
    return status === 'admin' ? userId : undefined;
  });
  /** Everything of the admin belongs to this person and this game, and starts over with another. */
  private readonly target = computed(() => `${this.adminId()} ${this.slug()}`);

  private readonly hiddenGame = resource({
    params: () => {
      const admin = this.adminId();
      return admin !== undefined && this.game() === null ? { admin, slug: this.slug() } : undefined;
    },
    loader: ({ params, abortSignal }) => this.api.hiddenGame(params.slug, abortSignal),
  });

  /** What the admin last changed here. It counts while the public catalogue is read again. */
  private readonly changed = linkedSignal({ source: this.target, computation: (): ShownGame | null => null });
  protected readonly confirming = linkedSignal({ source: this.target, computation: () => false });
  protected readonly pending = linkedSignal({ source: this.target, computation: () => false });
  protected readonly problem = linkedSignal({ source: this.target, computation: () => '' });
  protected readonly announcement = linkedSignal({ source: this.target, computation: () => '' });
  /** What to announce once the dialog has closed: behind an open one the page is inert. */
  private readonly toAnnounce = signal('');

  /** The game to show; null if there is none for this reader, undefined while that is not known. */
  protected readonly shown = computed((): ShownGame | null | undefined => {
    const changed = this.changed();
    if (changed) return changed;
    const game = this.game();
    if (game) return { game, hidden: false };
    if (game === undefined) return undefined;
    // Not public. The admin may still find it among the hidden games, once it is clear who reads.
    if (this.adminId() === undefined) return this.session.state().status === 'unknown' ? undefined : null;
    if (!this.hiddenGame.hasValue()) return undefined;
    const found = this.hiddenGame.value();
    return found ? { game: found, hidden: true } : null;
  });
  protected readonly loading = computed(
    () => this.games.isLoading() || this.hiddenGame.isLoading() || this.session.state().status === 'unknown',
  );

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
      const shown = this.shown();
      title.setTitle(withAppName(shown === null ? 'Game not found' : (shown?.game.name ?? 'Game')));
    });
    // The visitor reads a fixed text; what really went wrong is for the console.
    effect(() => {
      const error = this.games.error() ?? this.hiddenGame.error();
      if (error) {
        console.error(error);
        this.checkRight(error);
      }
    });
  }

  protected reload(): void {
    // The pressed button disappears with the error box. The way back stays.
    this.reloaded = true;
    this.wayBack()?.nativeElement.focus({ preventScroll: true });
    if (this.games.error()) this.games.reload();
    else this.hiddenGame.reload();
  }

  protected back(): void {
    // A tile marks its navigation. Going back then restores view, search, filters and scroll position.
    const state = this.location.getState() as { fromCatalogue?: boolean } | null;
    if (state?.fromCatalogue) {
      this.location.back();
    } else {
      void this.router.navigateByUrl('/games');
    }
  }

  protected askToHide(): void {
    if (this.pending()) return;
    this.problem.set('');
    this.announcement.set('');
    this.confirming.set(true);
  }

  protected dialogClosed(): void {
    this.confirming.set(false);
    this.focusVisibility();
    this.announcement.set(this.toAnnounce());
    this.toAnnounce.set('');
  }

  protected async setHidden(game: Game, hidden: boolean): Promise<void> {
    if (this.pending() || this.adminId() === undefined) return;
    const target = this.target();
    this.pending.set(true);
    this.problem.set('');
    this.announcement.set('');
    try {
      await this.api.setGameHidden(game.id, hidden);
    } catch (error) {
      this.checkRight(error);
      // A late answer about another game or for another account changes nothing here.
      if (this.target() !== target) return;
      this.problem.set(NOT_CHANGED);
      this.pending.set(false);
      return;
    }
    // The public catalogue is older than this change, whatever the page shows by now.
    this.store.refresh();
    if (this.target() !== target) return;
    this.pending.set(false);
    this.changed.set({ game, hidden });
    const done = hidden ? 'Game hidden.' : 'Game is visible again.';
    if (this.confirming()) {
      this.toAnnounce.set(done);
      this.confirming.set(false);
    } else {
      this.announcement.set(done);
      // The button stays in the page and now offers the other change.
      this.focusVisibility();
    }
  }

  private focusVisibility(): void {
    this.visibility()?.nativeElement.focus({ preventScroll: true });
  }

  /** The session may not know yet that this person is no longer the admin. */
  private checkRight(error: unknown): void {
    if (error instanceof GamesError && error.problem === 'notAllowed') void this.session.refresh();
  }
}
