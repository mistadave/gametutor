import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  linkedSignal,
  resource,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import { Constants } from '@core/database.types';
import { SessionService } from '@core/session.service';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { FilterGroupComponent } from '@shared/ui/filter-group/filter-group.component';
import { FilterMenuComponent } from '@shared/ui/filter-menu/filter-menu.component';
import { IconComponent } from '@shared/ui/icon/icon.component';
import { InputFieldComponent } from '@shared/ui/input-field/input-field.component';
import { SelectFieldComponent } from '@shared/ui/select-field/select-field.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { LinkCounts, LinksApi } from '../../../links';
import { GameTileComponent } from '../../components/game-tile/game-tile.component';
import type { Genre, Platform } from '../../model/game';
import { GameStore } from '../../data/game.store';
import { GamesApi, GamesError } from '../../data/games.api';
import {
  filterGames,
  GameFilter,
  isFilterActive,
  offeredGenres,
  offeredPlatforms,
  readFilter,
  readSort,
  toQueryParams,
} from '../../model/filter-games';

type Rankings = Awaited<ReturnType<LinksApi['gameRankings']>>;

const VIEWS = [
  { value: 'public', label: 'Public games' },
  { value: 'hidden', label: 'Hidden games' },
];

/** The selection with the value added or taken out, in the order of the database. */
const toggle = <T extends string>(all: readonly T[], selected: readonly T[], value: string): T[] =>
  all.filter((item) => selected.includes(item) !== (item === value));

@Component({
  selector: 'app-catalogue-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    FilterGroupComponent,
    FilterMenuComponent,
    GameTileComponent,
    IconComponent,
    InputFieldComponent,
    SelectFieldComponent,
    StatusMessageComponent,
  ],
  templateUrl: './catalogue-page.component.html',
  styleUrl: './catalogue-page.component.scss',
})
export class CataloguePageComponent {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly linksApi = inject(LinksApi);
  private readonly api = inject(GamesApi);
  private readonly session = inject(SessionService);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');
  private readonly sortSelect = viewChild(SelectFieldComponent);
  private readonly search = viewChild<InputFieldComponent, ElementRef<HTMLElement>>(
    InputFieldComponent,
    { read: ElementRef },
  );
  private readonly publicGames = inject(GameStore).games;
  protected readonly linkCounts = inject(LinkCounts);

  // The address is the only place where the filter is kept (D-14).
  protected readonly filter = computed(() => readFilter(this.params()));
  private readonly wantsHidden = computed(() => this.params().get('view') === 'hidden');
  protected readonly views = VIEWS;
  // Cosmetic only: the database decides who reads the hidden games.
  protected readonly isAdmin = computed(() => this.session.state().status === 'admin');
  protected readonly hiddenView = computed(() => this.isAdmin() && this.wantsHidden());
  // Kept apart from the shared store, and keyed by the admin and the view: with another account,
  // without the role or in the public view the list is gone at once, and a late answer is dropped.
  private readonly hiddenGames = resource({
    params: () => (this.hiddenView() ? `hidden ${this.session.state().userId}` : undefined),
    loader: ({ abortSignal }) => this.api.listHiddenGames(abortSignal),
  });
  /** The games of the chosen view. */
  protected readonly list = computed(() => (this.hiddenView() ? this.hiddenGames : this.publicGames));
  /** The rankings know public games only. */
  protected readonly sort = computed(() => (this.hiddenView() ? undefined : this.filter().sort));
  protected readonly sortOptions = [
    { value: 'popular', label: 'Popular' },
    { value: 'trending', label: 'Trending' },
  ];
  protected readonly rankings = resource({
    params: () => this.sort() ? true : undefined,
    loader: ({ abortSignal }) => this.linksApi.gameRankings(abortSignal),
  });
  private readonly knownRankings = linkedSignal<Rankings | undefined, Rankings | undefined>({
    source: () => this.rankings.hasValue() ? this.rankings.value() : undefined,
    computation: (rankings, previous) => rankings ?? previous?.value,
  });
  protected readonly loaded = computed(() => {
    const list = this.list();
    return list.hasValue() ? list.value() : [];
  });
  protected readonly genres = computed(() => offeredGenres(this.loaded(), this.filter()));
  protected readonly platforms = computed(() => offeredPlatforms(this.loaded(), this.filter()));
  /** The chosen genres and platforms, shown beside the count because the menus hide them. */
  protected readonly chosen = computed(() => [
    ...this.genres().filter(({ value }) => this.filter().genres.includes(value)),
    ...this.platforms().filter(({ value }) => this.filter().platforms.includes(value)),
  ]);
  protected readonly visible = computed(() => {
    const filter = this.filter();
    const games = filterGames(this.loaded(), filter);
    const sort = this.sort();
    const scores = sort && this.knownRankings();
    if (!sort || !scores) return games;
    return games.sort((a, b) => (scores.get(b.slug)?.[sort] ?? 0) - (scores.get(a.slug)?.[sort] ?? 0));
  });
  protected readonly active = computed(() => isFilterActive(this.filter()));
  protected readonly count = computed(() => {
    const total = this.loaded().length;
    const all = `${total} ${total === 1 ? 'game' : 'games'}`;
    return this.active() ? `${this.visible().length} of ${all}` : all;
  });

  constructor() {
    // Read on every opening: links may have been added or removed since the last one.
    this.linkCounts.refresh();
    // The visitor reads a fixed text; what really went wrong is for the console.
    effect(() => {
      const error = this.list().error();
      if (error) {
        console.error(error);
        // The session may not know yet that this person is no longer the admin.
        if (error instanceof GamesError && error.problem === 'notAllowed') void this.session.refresh();
      }
    });
  }

  /** Writes the changed filter into the address, without a history entry and without scrolling. */
  protected change(part: Partial<GameFilter>): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: this.queryParams({ ...this.filter(), ...part }, this.wantsHidden()),
      replaceUrl: true,
      scroll: 'manual',
    });
  }

  /** The view is in the address too, so that "Back to games" leads to the same one. */
  protected changeView(value: string): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: this.queryParams(this.filter(), value === 'hidden'),
      replaceUrl: true,
      scroll: 'manual',
    });
  }

  protected changeSort(value: string): void {
    this.change({ sort: readSort(value) });
  }

  protected reloadRankings(): void {
    this.sortSelect()?.focus({ preventScroll: true });
    this.rankings.reload();
  }

  protected toggleGenre(value: string): void {
    this.keepFocus(offeredGenres(this.loaded(), { ...this.filter(), genres: [] }), value);
    this.change({ genres: toggle(Constants.public.Enums.genre, this.filter().genres, value) });
  }

  protected togglePlatform(value: string): void {
    this.keepFocus(offeredPlatforms(this.loaded(), { ...this.filter(), platforms: [] }), value);
    this.change({ platforms: toggle(Constants.public.Enums.platform, this.filter().platforms, value) });
  }

  protected remove({ value }: { value: Genre | Platform }): void {
    const { genres, platforms } = this.filter();
    this.change({
      genres: genres.filter((genre) => genre !== value),
      platforms: platforms.filter((platform) => platform !== value),
    });
    // The pressed button disappears.
    this.focusSearch();
  }

  protected clearFilters(): void {
    this.change({ q: '', genres: [], platforms: [] });
    // The pressed button disappears with the filters, so the focus would be lost.
    this.focusSearch();
  }

  protected reload(): void {
    // The pressed button disappears with the error box. The heading stays in every state.
    this.heading().nativeElement.focus({ preventScroll: true });
    this.list().reload();
    this.linkCounts.refresh();
    this.rankings.reload();
  }

  private queryParams(filter: GameFilter, hidden: boolean) {
    return { ...toQueryParams(filter), view: hidden ? 'hidden' : null };
  }

  /** A value that no game has is offered only while selected, so releasing it removes its button. */
  private keepFocus(ofTheGames: readonly { value: string }[], pressed: string): void {
    if (!ofTheGames.some((option) => option.value === pressed)) {
      this.focusSearch();
    }
  }

  private focusSearch(): void {
    this.search()?.nativeElement.querySelector('input')?.focus({ preventScroll: true });
  }
}
