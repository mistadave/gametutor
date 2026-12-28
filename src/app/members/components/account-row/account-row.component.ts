import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Account } from '../../model/account';

@Component({
  selector: 'app-account-row',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
})
export class AccountRowComponent {
  readonly account = input.required<Account>();
  readonly own = input<boolean>(false);
}
