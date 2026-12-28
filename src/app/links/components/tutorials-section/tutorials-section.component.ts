import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  resource,
  viewChild,
} from '@angular/core';

import { ButtonComponent } from '@shared/ui/button/button.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { LinksApi } from '../../data/links.api';
import { LinkRowComponent } from '../link-row/link-row.component';

/** The section "Tutorials" on the page of a game, in every state of its links. */
@Component({
  selector: 'app-tutorials-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LinkRowComponent, StatusMessageComponent, ButtonComponent],
  templateUrl: './tutorials-section.component.html',
  styleUrl: './tutorials-section.component.scss',
})
export class TutorialsSectionComponent {
  private readonly api = inject(LinksApi);

  readonly slug = input.required<string>();
  readonly gameName = input.required<string>();

  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  protected readonly links = resource({
    params: () => this.slug(),
    loader: ({ params, abortSignal }) => this.api.gameLinks(params, abortSignal),
  });

  protected readonly visible = computed(() =>
    this.links.hasValue() ? this.links.value().filter((link) => link.removedAt === null) : [],
  );

  /** The line above the list. Empty while there are no rows. */
  protected readonly count = computed(() => {
    if (!this.links.hasValue()) return '';
    const total = this.visible().length;
    if (total === 0) return '';
    return total === 1 ? '1 link' : `${total} links`;
  });

  constructor() {
    // The visitor reads a fixed text; what really went wrong is for the console.
    effect(() => {
      const error = this.links.error();
      if (error) {
        console.error(error);
      }
    });
  }

  protected reload(): void {
    // The pressed button disappears with the error box. The heading stays in every state.
    this.heading().nativeElement.focus({ preventScroll: true });
    this.links.reload();
  }
}
