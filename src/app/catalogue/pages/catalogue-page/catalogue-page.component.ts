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
import { ButtonComponent } from '@shared/ui/button/button.component';
import { FilterGroupComponent } from '@shared/ui/filter-group/filter-group.component';
import { IconComponent } from '@shared/ui/icon/icon.component';
import { InputFieldComponent } from '@shared/ui/input-field/input-field.component';
import { SelectFieldComponent } from '@shared/ui/select-field/select-field.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { LinkCounts, LinksApi } from '../../../links';
import { GameTileComponent } from '../../components/game-tile/game-tile.component';
import { GameStore } from '../../data/game.store';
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

/** The selection with the value added or taken out, in the order of the database. */
const toggle = <T extends string>(all: readonly T[], selected: readonly T[], value: string): T[] =>
  all.filter((item) => selected.includes(item) !== (item === value));

@Component({
  selector: 'app-catalogue-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    FilterGroupComponent,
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
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');
  private readonly sortSelect = viewChild(SelectFieldComponent);
  private readonly search = viewChild<InputFieldComponent, ElementRef<HTMLElement>>(
    InputFieldComponent,
    { read: ElementRef },
  );
  protected readonly games = inject(GameStore).games;
  protected readonly linkCounts = inject(LinkCounts);

  // The address is the only place where the filter is kept (D-14).
  protected readonly filter = computed(() => readFilter(this.params()));
  protected readonly sortOptions = [
    { value: 'popular', label: 'Popular' },
    { value: 'trending', label: 'Trending' },
  ];
  protected readonly rankings = resource({
    params: () => this.filter().sort ? true : undefined,
    loader: ({ abortSignal }) => this.linksApi.gameRankings(abortSignal),
  });
  private readonly knownRankings = linkedSignal<Rankings | undefined, Rankings | undefined>({
    source: () => this.rankings.hasValue() ? this.rankings.value() : undefined,
    computation: (rankings, previous) => rankings ?? previous?.value,
  });
  private readonly loaded = computed(() => (this.games.hasValue() ? this.games.value() : []));
  protected readonly genres = computed(() => offeredGenres(this.loaded(), this.filter()));
  protected readonly platforms = computed(() => offeredPlatforms(this.loaded(), this.filter()));
  protected readonly visible = computed(() => {
    const filter = this.filter();
    const games = filterGames(this.loaded(), filter);
    const scores = filter.sort && this.knownRankings();
    if (!filter.sort || !scores) return games;
    const sort = filter.sort;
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
      const error = this.games.error();
      if (error) {
        console.error(error);
      }
    });
  }

  /** Writes the changed filter into the address, without a history entry and without scrolling. */
  protected change(part: Partial<GameFilter>): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: toQueryParams({ ...this.filter(), ...part }),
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

  protected clearFilters(): void {
    this.change({ q: '', genres: [], platforms: [] });
    // The pressed button disappears with the filters, so the focus would be lost.
    this.focusSearch();
  }

  protected reload(): void {
    // The pressed button disappears with the error box. The heading stays in every state.
    this.heading().nativeElement.focus({ preventScroll: true });
    this.games.reload();
    this.linkCounts.refresh();
    this.rankings.reload();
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
