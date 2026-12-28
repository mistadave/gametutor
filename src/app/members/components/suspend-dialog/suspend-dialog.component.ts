import { ChangeDetectionStrategy, Component, inject, input, linkedSignal, output, signal } from '@angular/core';
import { form, FormField, FormRoot, required, validate } from '@angular/forms/signals';

import { ButtonComponent } from '@shared/ui/button/button.component';
import { DialogComponent } from '@shared/ui/dialog/dialog.component';
import { InputFieldComponent } from '@shared/ui/input-field/input-field.component';
import { NoticeComponent } from '@shared/ui/notice/notice.component';
import { MembersApi, MembersProblem, NOT_ANSWERED, problemOf } from '../../data/members.api';
import { Account } from '../../model/account';

const NO_REASON = 'Enter a reason. The member will see it.';

/** Asks for the reason of a suspension. It is open while it has an account. */
@Component({
  selector: 'app-suspend-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, DialogComponent, FormField, FormRoot, InputFieldComponent, NoticeComponent],
  template: `
    <app-dialog [heading]="'Suspend ' + (account()?.pseudonym ?? '') + '?'" [open]="open()" (closed)="close()">
      @if (account(); as member) {
        <p>They can still sign in and browse, but cannot contribute. They will see the reason you enter.</p>
        <form class="form" [formRoot]="suspendForm">
          <!-- The first field of the dialog, so the browser gives it the focus. -->
          <app-input-field label="Reason" [maxlength]="200" [formField]="suspendForm.reason" />
          @if (problem()) {
            <app-notice kind="alert" role="alert"><p>{{ problem() }}</p></app-notice>
          }
          <div class="actions">
            <button appButton variant="danger" type="submit" [attr.aria-disabled]="pending() || null">
              {{ pending() ? 'Suspending…' : 'Suspend member' }}
            </button>
            <button appButton type="button" (click)="open.set(false)">Keep member active</button>
          </div>
        </form>
      }
    </app-dialog>
  `,
})
export class SuspendDialogComponent {
  private readonly members = inject(MembersApi);

  readonly account = input<Account | null>(null);
  /** The database has suspended them, also if the dialog was closed meanwhile. */
  readonly suspended = output<Account>();
  readonly refused = output<MembersProblem>();
  readonly closed = output<void>();

  protected readonly open = linkedSignal(() => this.account() !== null);
  // Both start over with the next account.
  protected readonly pending = linkedSignal(() => (this.account(), false));
  protected readonly problem = linkedSignal(() => (this.account(), ''));

  private readonly data = signal({ reason: '' });

  protected readonly suspendForm = form(
    this.data,
    (path) => {
      required(path.reason, { message: NO_REASON });
      validate(path.reason, ({ value }) => (value().trim() ? undefined : { kind: 'rule', message: NO_REASON }));
    },
    {
      submission: {
        // Not waited for: the form would stay "submitting" for the next account.
        action: async () => void this.suspend(),
        onInvalid: (tree) => tree.reason().focusBoundControl(),
      },
    },
  );

  protected close(): void {
    this.suspendForm().reset({ reason: '' });
    this.closed.emit();
  }

  private async suspend(): Promise<void> {
    const member = this.account();
    if (!member || this.pending()) return;
    this.pending.set(true);
    this.problem.set('');
    try {
      await this.members.suspend(member.userId, this.data().reason.trim());
      this.suspended.emit(member);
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
