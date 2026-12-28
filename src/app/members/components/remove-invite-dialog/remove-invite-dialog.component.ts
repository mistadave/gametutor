import { ChangeDetectionStrategy, Component, inject, input, linkedSignal, output } from '@angular/core';

import { ButtonComponent } from '@shared/ui/button/button.component';
import { DialogComponent } from '@shared/ui/dialog/dialog.component';
import { NoticeComponent } from '@shared/ui/notice/notice.component';
import { MembersApi, MembersProblem, NOT_ANSWERED, problemOf } from '../../data/members.api';
import { Account } from '../../model/account';

/** Asks before an open invite is removed. It is open while it has an account. */
@Component({
  selector: 'app-remove-invite-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, DialogComponent, NoticeComponent],
  template: `
    <app-dialog [heading]="'Remove the invite for ' + (account()?.email ?? '') + '?'" [open]="open()" (closed)="closed.emit()">
      @if (account(); as invite) {
        <p>The link stops working. You can invite this address again later.</p>
        @if (problem()) {
          <app-notice kind="alert" role="alert"><p>{{ problem() }}</p></app-notice>
        }
        <div class="actions">
          <button appButton variant="danger" type="button" [attr.aria-disabled]="pending() || null" (click)="remove(invite)">
            {{ pending() ? 'Removing…' : 'Remove invite' }}
          </button>
          <button appButton type="button" autofocus (click)="open.set(false)">Keep invite</button>
        </div>
      }
    </app-dialog>
  `,
})
export class RemoveInviteDialogComponent {
  private readonly members = inject(MembersApi);

  readonly account = input<Account | null>(null);
  /** The database has removed it, also if the dialog was closed meanwhile. */
  readonly removed = output<Account>();
  readonly refused = output<MembersProblem>();
  readonly closed = output<void>();

  protected readonly open = linkedSignal(() => this.account() !== null);
  // Both start over with the next account.
  protected readonly pending = linkedSignal(() => (this.account(), false));
  protected readonly problem = linkedSignal(() => (this.account(), ''));

  protected async remove(invite: Account): Promise<void> {
    if (this.pending()) return;
    this.pending.set(true);
    this.problem.set('');
    try {
      await this.members.removeInvite(invite.userId);
      this.removed.emit(invite);
      // An answer that comes late must not close the dialog of another account.
      if (this.account() === invite) this.open.set(false);
    } catch (error) {
      const problem = problemOf(error);
      this.refused.emit(problem);
      if (this.account() !== invite) return;
      this.problem.set(problem === 'alreadyJoined' ? 'This person has already joined. Reload the members.' : NOT_ANSWERED);
      this.pending.set(false);
    }
  }
}
