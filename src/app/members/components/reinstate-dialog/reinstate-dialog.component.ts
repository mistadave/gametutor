import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { MembersProblem } from '../../data/members.api';
import { Account } from '../../model/account';

@Component({
  selector: 'app-reinstate-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
})
export class ReinstateDialogComponent {
  readonly account = input<Account | null>(null);
  readonly reinstated = output<Account>();
  readonly refused = output<MembersProblem>();
  readonly closed = output<void>();
}
