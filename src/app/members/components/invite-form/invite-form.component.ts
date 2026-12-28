import { ChangeDetectionStrategy, Component, output } from '@angular/core';

import { CreatedLink } from '../../data/members.api';

@Component({
  selector: 'app-invite-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<label>-<input /></label><button appButton type="submit">-</button>',
})
export class InviteFormComponent {
  readonly created = output<{ email: string; link: CreatedLink }>();

  focus(): void {}
}
