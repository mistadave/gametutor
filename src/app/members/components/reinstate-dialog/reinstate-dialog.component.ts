import { ChangeDetectionStrategy, Component, inject, input, linkedSignal, output } from '@angular/core';

import { ButtonComponent } from '@shared/ui/button/button.component';
import { DialogComponent } from '@shared/ui/dialog/dialog.component';
import { NoticeComponent } from '@shared/ui/notice/notice.component';
import { MembersApi, MembersProblem, NOT_ANSWERED, problemOf } from '../../data/members.api';
import { Account } from '../../model/account';

/** Asks before a suspension is lifted. It is open while it has an account. */
@Component({
  selector: 'app-reinstate-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, DialogComponent, NoticeComponent],
  template: `
    <app-dialog [heading]="'Reinstate ' + (account()?.pseudonym ?? '') + '?'" [open]="open()" (closed)="closed.emit()">
      @if (account(); as member) {
        <p>They can contribute again. The notice and its reason are removed.</p>
        @if (problem()) {
          <app-notice kind="alert" role="alert"><p>{{ problem() }}</p></app-notice>
        }
        <div class="actions">
          <button appButton variant="primary" type="button" [attr.aria-disabled]="pending() || null" (click)="reinstate(member)">
            {{ pending() ? 'Reinstating…' : 'Reinstate member' }}
          </button>
          <button appButton type="button" autofocus (click)="open.set(false)">Keep suspension</button>
        </div>
      }
    </app-dialog>
  `,
})
export class ReinstateDialogComponent {
  private readonly members = inject(MembersApi);

  readonly account = input<Account | null>(null);
  /** The database has reinstated them, also if the dialog was closed meanwhile. */
  readonly reinstated = output<Account>();
  readonly refused = output<MembersProblem>();
  readonly closed = output<void>();

  protected readonly open = linkedSignal(() => this.account() !== null);
  // Both start over with the next account.
  protected readonly pending = linkedSignal(() => (this.account(), false));
  protected readonly problem = linkedSignal(() => (this.account(), ''));

  protected async reinstate(member: Account): Promise<void> {
    if (this.pending()) return;
    this.pending.set(true);
    this.problem.set('');
    try {
      await this.members.reinstate(member.userId);
      this.reinstated.emit(member);
      // An answer that comes late must not close the dialog of another account.
      if (this.account() === member) this.open.set(false);
    } catch (error) {
      this.refused.emit(problemOf(error));
      if (this.account() !== member) return;
      this.problem.set(NOT_ANSWERED);
      this.pending.set(false);
    }
  }
}
