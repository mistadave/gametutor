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
  viewChildren,
} from '@angular/core';

import { SessionService } from '@core/session.service';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { AccountRowComponent, RowAction } from '../../components/account-row/account-row.component';
import { InviteFormComponent } from '../../components/invite-form/invite-form.component';
import { LinkDialogComponent, ShownLink } from '../../components/link-dialog/link-dialog.component';
import { RemoveInviteDialogComponent } from '../../components/remove-invite-dialog/remove-invite-dialog.component';
import { CreatedLink, MembersApi, MembersProblem, NOT_ANSWERED, problemOf } from '../../data/members.api';
import { Account, joinedMembers, openInvites } from '../../model/account';
import { portalLink } from '../../model/portal-link';

/** The server knows of a change that the lists do not show yet. */
const OUTDATED: MembersProblem[] = ['alreadyJoined', 'alreadyMember', 'noSuchAccount'];

@Component({
  selector: 'app-members-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AccountRowComponent,
    ButtonComponent,
    InviteFormComponent,
    LinkDialogComponent,
    RemoveInviteDialogComponent,
    StatusMessageComponent,
  ],
  templateUrl: './members-page.component.html',
  styleUrl: './members-page.component.scss',
})
export class MembersPageComponent {
  private readonly document = inject(DOCUMENT);
  private readonly api = inject(MembersApi);
  private readonly session = inject(SessionService);
  private readonly inviteForm = viewChild.required(InviteFormComponent);
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');
  private readonly invitesHeading = viewChild<ElementRef<HTMLElement>>('invitesHeading');
  private readonly membersHeading = viewChild<ElementRef<HTMLElement>>('membersHeading');
  private readonly rows = viewChildren(AccountRowComponent);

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
  /** The account whose row asked for that link; null for the invite form. */
  private linkFor: Account | null = null;

  /** User ids for which a link is being created. */
  protected readonly working = signal<ReadonlySet<string>>(new Set());
  /** Why the last action of a row failed, by user id. */
  protected readonly problems = signal<Readonly<Record<string, string>>>({});
  /** The account a question is open about. The dialogs are here, so reading the lists cannot close them. */
  protected readonly removing = signal<Account | null>(null);
  /** The result of the last change, for the screen reader. */
  protected readonly announcement = signal('');
  /** What a confirmed change does once its dialog has closed, which gives the focus back first. */
  private afterClose?: () => void;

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
    this.show(email, link, null);
  }

  protected act(account: Account, action: RowAction): void {
    this.announcement.set('');
    if (action === 'remove') this.removing.set(account);
    else void this.createLink(account);
  }

  /** New invite link or recovery link, without a question. */
  private async createLink(account: Account): Promise<void> {
    const { userId, email, pseudonym, joinedAt } = account;
    if (this.working().has(userId)) return;
    this.working.update((ids) => new Set(ids).add(userId));
    this.setProblem(userId, '');
    try {
      const link = await (joinedAt ? this.api.createRecovery(userId) : this.api.createInvite(email));
      this.show(joinedAt ? (pseudonym ?? email) : email, link, account);
    } catch (error) {
      const problem = problemOf(error);
      this.setProblem(userId, problem === 'alreadyMember' ? 'This person has already joined. Reload the members.' : NOT_ANSWERED);
      this.refused(problem);
    }
    this.working.update((ids) => new Set([...ids].filter((id) => id !== userId)));
  }

  private show(name: string, link: CreatedLink, from: Account | null): void {
    this.linkFor = from;
    const url = portalLink(this.document.baseURI, link);
    this.shown.set({ name, url, joined: link.joined, earlier: link.earlier });
    this.stale.set(true);
  }

  private setProblem(userId: string, text: string): void {
    this.problems.update((problems) => ({ ...problems, [userId]: text }));
  }

  protected refused(problem: MembersProblem): void {
    // No longer the admin, or signed out: the gate around the page says so once the session knows.
    if (problem === 'notAdmin') void this.session.refresh();
    if (OUTDATED.includes(problem)) this.stale.set(true);
  }

  protected removed(invite: Account): void {
    this.confirmed(this.removing() === invite, `Invite for ${invite.email} removed.`, () =>
      this.invitesHeading()?.nativeElement.focus(),
    );
  }

  /** The database has confirmed a change. Its dialog may still be open, or closed by now. */
  private confirmed(dialogOpen: boolean, text: string, focus: () => void): void {
    this.stale.set(true);
    const announce = () => this.announcement.set(text);
    if (!dialogOpen) return announce();
    // Behind the open dialog the page is inert, where nothing is announced or focused.
    this.afterClose = () => {
      announce();
      focus();
    };
  }

  protected questionClosed(): void {
    const account = this.removing();
    this.removing.set(null);
    if (this.afterClose) this.afterClose();
    else if (account) this.keepFocus(account);
    this.afterClose = undefined;
  }

  protected linkClosed(): void {
    this.shown.set(null);
    if (this.linkFor) this.keepFocus(this.linkFor);
    else this.inviteForm().focus();
  }

  /**
   * For a closed dialog of a row. The browser gives the focus back to the button that opened it;
   * this is for when that button is gone.
   */
  private keepFocus({ userId, joinedAt }: Account): void {
    const active = this.document.activeElement;
    if (active && active !== this.document.body && !active.closest('dialog:not([open])')) return;
    const row = this.rows().find((entry) => entry.account().userId === userId);
    if (row) return row.focusName();
    const list = joinedAt ? this.membersHeading() : this.invitesHeading();
    (list ?? this.heading()).nativeElement.focus();
  }
}
