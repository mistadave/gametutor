import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import { ButtonComponent } from '@shared/ui/button/button.component';
import { IconComponent } from '@shared/ui/icon/icon.component';
import { InputFieldComponent } from '@shared/ui/input-field/input-field.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { GameTileComponent } from '../../components/game-tile/game-tile.component';
import { GameStore } from '../../data/game.store';
import {
  filterGames,
  GameFilter,
  isFilterActive,
  readFilter,
  toQueryParams,
} from '../../model/filter-games';

@Component({
  selector: 'app-catalogue-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    GameTileComponent,
    IconComponent,
    InputFieldComponent,
    StatusMessageComponent,
  ],
  templateUrl: './catalogue-page.component.html',
  styleUrl: './catalogue-page.component.scss',
})
export class CataloguePageComponent {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  private readonly search = viewChild<InputFieldComponent, ElementRef<HTMLElement>>(
    InputFieldComponent,
    { read: ElementRef },
  );
  protected readonly games = inject(GameStore).games;

  // The address is the only place where the filter is kept (D-14).
  protected readonly filter = computed(() => readFilter(this.params()));
  private readonly loaded = computed(() => (this.games.hasValue() ? this.games.value() : []));
  protected readonly visible = computed(() => filterGames(this.loaded(), this.filter()));
  protected readonly active = computed(() => isFilterActive(this.filter()));
  protected readonly count = computed(() => {
    const total = this.loaded().length;
    const all = `${total} ${total === 1 ? 'game' : 'games'}`;
    return this.active() ? `${this.visible().length} of ${all}` : all;
  });

  constructor() {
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

  protected clearFilters(): void {
    this.change({ q: '', genres: [], platforms: [] });
    // The pressed button disappears with the filters, so the focus would be lost.
    this.search()?.nativeElement.querySelector('input')?.focus({ preventScroll: true });
  }
}
