import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  resource,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { SessionService } from '@core/session.service';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { LinksApi } from '../../data/links.api';
import { LinkFormDialogComponent } from '../link-form-dialog/link-form-dialog.component';
import { LinkRowComponent } from '../link-row/link-row.component';

/** The section "Tutorials" on the page of a game, in every state of its links. */
@Component({
  selector: 'app-tutorials-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, LinkFormDialogComponent, LinkRowComponent, RouterLink, StatusMessageComponent],
  templateUrl: './tutorials-section.component.html',
  styleUrl: './tutorials-section.component.scss',
})
export class TutorialsSectionComponent {
  private readonly api = inject(LinksApi);
  private readonly session = inject(SessionService);

  readonly slug = input.required<string>();
  readonly gameName = input.required<string>();

  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');
  private readonly rows = viewChildren(LinkRowComponent);

  protected readonly links = resource({
    params: () => this.slug(),
    loader: ({ params, abortSignal }) => this.api.gameLinks(params, abortSignal),
  });

  protected readonly visible = computed(() =>
    this.links.hasValue() ? this.links.value().filter((link) => link.removedAt === null) : [],
  );

  // Cosmetic only: the database decides who may add. Never a parameter of the read, or the list
  // would flash while the sign-in is checked.
  protected readonly account = computed(() => this.session.state().status);
  protected readonly canAdd = computed(() => ['member', 'admin'].includes(this.account()));

  protected readonly formOpen = signal(false);
  /** The result of an addition, for the screen reader. */
  protected readonly announcement = signal('');
  /** The list is older than the last addition. */
  private readonly stale = signal(false);
  /** The new link, while the dialog that added it is still open. */
  private readonly behindDialog = signal<string | undefined>(undefined);
  /** The link whose row gets the focus as soon as it is there. */
  private readonly focusId = signal<string | undefined>(undefined);

  /** The line above the list. Empty while there are no rows. */
  protected readonly count = computed(() => {
    if (!this.links.hasValue()) return '';
    const total = this.visible().length;
    if (total === 0) return '';
    return total === 1 ? '1 link' : `${total} links`;
  });

  constructor() {
    // Waits for a running load: a reload during one would be dropped, and it may miss the new link.
    effect(() => {
      if (this.stale() && !this.links.isLoading()) {
        this.stale.set(false);
        this.links.reload();
      }
    });
    afterRenderEffect(() => {
      const id = this.focusId();
      if (id === undefined) return;
      const row = this.rows().find((entry) => entry.link().id === id);
      if (row) row.focusTitle();
      // A read is still to come or on its way, or the row is not rendered yet.
      else if (this.stale() || this.links.isLoading() || this.visible().some((link) => link.id === id)) return;
      // The link is gone.
      else this.focusHeading();
      this.focusId.set(undefined);
    });
    // The visitor reads a fixed text; what really went wrong is for the console.
    effect(() => {
      const error = this.links.error();
      if (error) {
        console.error(error);
      }
    });
  }

  protected openForm(): void {
    // So that the next "Link added." is new to the screen reader.
    this.announcement.set('');
    this.formOpen.set(true);
  }

  protected added({ id }: { id: string }): void {
    this.stale.set(true);
    // Behind the open dialog the page is inert, where nothing is announced or focused.
    if (this.formOpen()) this.behindDialog.set(id);
    else this.announcement.set('Link added.');
  }

  protected formClosed(): void {
    const id = this.behindDialog();
    if (id === undefined) return;
    this.behindDialog.set(undefined);
    this.announcement.set('Link added.');
    this.focusId.set(id);
  }

  /** For a link that the database named when it refused the same address. */
  protected showLink(id: string): void {
    this.focusId.set(id);
    if (!this.visible().some((link) => link.id === id)) this.stale.set(true);
  }

  protected focusHeading(): void {
    this.heading().nativeElement.focus();
  }

  protected reload(): void {
    // The pressed button disappears with the error box. The heading stays in every state.
    this.heading().nativeElement.focus({ preventScroll: true });
    this.links.reload();
  }
}
