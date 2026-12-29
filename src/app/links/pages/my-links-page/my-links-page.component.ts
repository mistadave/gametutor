import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { SessionService } from '@core/session.service';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { DeleteLinkDialogComponent } from '../../components/delete-link-dialog/delete-link-dialog.component';
import { LinkFormDialogComponent } from '../../components/link-form-dialog/link-form-dialog.component';
import { LinkRowComponent } from '../../components/link-row/link-row.component';
import { LinksApi, LinksProblem, problemOf } from '../../data/links.api';
import { OwnLink } from '../../model/link';

/** The own links of all games, in every state of their read, and what their author can do with them. */
@Component({
  selector: 'app-my-links-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    DeleteLinkDialogComponent,
    LinkFormDialogComponent,
    LinkRowComponent,
    RouterLink,
    StatusMessageComponent,
  ],
  templateUrl: './my-links-page.component.html',
  styleUrl: './my-links-page.component.scss',
})
export class MyLinksPageComponent {
  private readonly api = inject(LinksApi);
  private readonly session = inject(SessionService);
  /** Decides what the page says, never what it reads. */
  protected readonly account = this.session.state;
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** Not for a suspended member, and not while it is unknown whether the person is one. */
  protected readonly mayChange = computed(() => {
    const { status } = this.account();
    return status === 'member' || status === 'admin';
  });

  // Held by the page and by no service: own links and reasons must not outlive the page or a sign-out.
  protected readonly links = resource({
    loader: ({ abortSignal }) => this.api.myLinks(abortSignal),
  });

  /** The link whose form is open. The dialogs are outside the list, so reading again cannot close them. */
  protected readonly editing = signal<OwnLink | null>(null);
  /** The link whose delete question is open. */
  protected readonly deleting = signal<OwnLink | null>(null);
  /** The list is older than the last change. */
  private readonly stale = signal(false);
  /** A form opened from it now would hold, and save, the values from before that change. */
  protected readonly outdated = computed(() => this.stale() || this.links.isLoading());
  /** The result of the last change, for the screen reader. */
  protected readonly announcement = signal('');
  /** What to announce once the dialog has closed: behind an open one the page is inert. */
  private readonly toAnnounce = signal('');
  /** The link whose row loses its buttons: its closed dialog leaves the focus on the heading. */
  private readonly goneId = signal<string | null>(null);

  constructor() {
    // Waits for a running load: a reload during one would be dropped, and it may miss the change.
    effect(() => {
      if (this.stale() && !this.links.isLoading()) {
        this.stale.set(false);
        this.links.reload();
      }
    });
    // The visitor reads a fixed text; what really went wrong is for the console.
    effect(() => {
      const error = this.links.error();
      if (!error) return;
      console.error(error);
      // Signed out: the gate around the page says so once the session knows.
      if (problemOf(error) === 'notAllowed') void this.session.refresh();
    });
  }

  protected reload(): void {
    // The pressed button disappears with the error box. The heading stays in every state.
    this.heading().nativeElement.focus({ preventScroll: true });
    this.links.reload();
  }

  protected edit(link: OwnLink): void {
    if (this.outdated()) return;
    this.opening();
    this.editing.set(link);
  }

  protected ask(link: OwnLink): void {
    this.opening();
    this.deleting.set(link);
  }

  protected saved(): void {
    this.stale.set(true);
    this.tell('Changes saved.');
  }

  protected deleted(link: OwnLink): void {
    this.stale.set(true);
    if (this.deleting() === link) this.goneId.set(link.id);
    // The question was closed meanwhile: the focus must not go with the row.
    else if (this.button('delete', link)?.closest('li')?.contains(document.activeElement)) {
      this.heading().nativeElement.focus();
    }
    this.tell(`"${link.title}" deleted.`);
  }

  /** `id` names the refused link. Without one the right to change is gone. */
  protected refused(problem: LinksProblem, id?: string): void {
    if (problem === 'linkRemoved' || problem === 'noSuchLink') this.stale.set(true);
    else if (problem !== 'notAllowed') return;
    const open = this.editing() ?? this.deleting();
    if (!open) {
      if (problem === 'notAllowed') this.heading().nativeElement.focus();
    }
    // A late answer about another link leaves the row of the open dialog as it is.
    else if (problem === 'notAllowed' || open.id === id) this.goneId.set(open.id);
  }

  protected closed(): void {
    const editing = this.editing();
    const link = editing ?? this.deleting();
    if (!link) return;
    this.editing.set(null);
    this.deleting.set(null);
    this.announcement.set(this.toAnnounce());
    this.toAnnounce.set('');
    // Also where the browser gives no focus back, and for a button that is gone.
    const button = link.id === this.goneId() ? null : this.button(editing ? 'edit' : 'delete', link);
    (button ?? this.heading().nativeElement).focus();
  }

  private opening(): void {
    this.announcement.set('');
    this.goneId.set(null);
  }

  private tell(text: string): void {
    if (this.editing() || this.deleting()) this.toAnnounce.set(text);
    else this.announcement.set(text);
  }

  private button(action: 'edit' | 'delete', link: OwnLink): HTMLElement | null {
    return this.element.querySelector(`[data-${action}="${link.id}"]`);
  }
}
