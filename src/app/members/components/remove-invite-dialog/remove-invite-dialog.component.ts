import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { MembersProblem } from '../../data/members.api';
import { Account } from '../../model/account';

@Component({
  selector: 'app-remove-invite-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
})
export class RemoveInviteDialogComponent {
  readonly account = input<Account | null>(null);
  readonly removed = output<Account>();
  readonly refused = output<MembersProblem>();
  readonly closed = output<void>();
}
