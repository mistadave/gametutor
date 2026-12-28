import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  resource,
  signal,
  viewChild,
} from '@angular/core';

import { SessionService } from '@core/session.service';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { AccountRowComponent } from '../../components/account-row/account-row.component';
import { InviteFormComponent } from '../../components/invite-form/invite-form.component';
import { LinkDialogComponent, ShownLink } from '../../components/link-dialog/link-dialog.component';
import { CreatedLink, MembersApi, problemOf } from '../../data/members.api';
import { joinedMembers, openInvites } from '../../model/account';
import { portalLink } from '../../model/portal-link';

@Component({
  selector: 'app-members-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AccountRowComponent,
    ButtonComponent,
    InviteFormComponent,
    LinkDialogComponent,
    StatusMessageComponent,
  ],
  templateUrl: './members-page.component.html',
  styleUrl: './members-page.component.scss',
})
export class MembersPageComponent {
  private readonly address = inject(DOCUMENT).baseURI;
  private readonly api = inject(MembersApi);
  private readonly session = inject(SessionService);
  private readonly inviteForm = viewChild.required(InviteFormComponent);
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  // Held by the page and by no service: member data must not outlive the page or a sign-out.
  protected readonly accounts = resource({
    loader: ({ abortSignal }) => this.api.listAccounts(abortSignal),
  });
  private readonly loaded = computed(() => (this.accounts.hasValue() ? this.accounts.value() : []));
  protected readonly invites = computed(() => openInvites(this.loaded()));
  protected readonly members = computed(() => joinedMembers(this.loaded()));
  protected readonly ownId = computed(() => this.session.state().userId);
  protected readonly alone = computed(() => this.members().every((member) => member.userId === this.ownId()));

  /** The lists are older than the last change. */
  private readonly stale = signal(false);

  /** The one place that holds a created link. Closing the dialog empties it. */
  protected readonly shown = signal<ShownLink | null>(null);

  constructor() {
    // Waits for a running load: a reload during one would be dropped, and it may miss the change.
    effect(() => {
      if (this.stale() && !this.accounts.isLoading()) {
        this.stale.set(false);
        this.accounts.reload();
      }
    });
    // The visitor reads a fixed text; what really went wrong is for the console.
    effect(() => {
      const error = this.accounts.error();
      if (!error) return;
      console.error(error);
      // No longer the admin, or signed out: the gate around the page says so once the session knows.
      if (problemOf(error) === 'notAdmin') void this.session.refresh();
    });
  }

  protected reload(): void {
    // The pressed button disappears with the error box. The heading stays in every state.
    this.heading().nativeElement.focus({ preventScroll: true });
    this.accounts.reload();
  }

  protected invited({ email, link }: { email: string; link: CreatedLink }): void {
    this.shown.set({ name: email, url: portalLink(this.address, link), joined: link.joined, earlier: link.earlier });
    this.stale.set(true);
  }

  protected linkClosed(): void {
    this.shown.set(null);
    this.inviteForm().focus();
  }
}
