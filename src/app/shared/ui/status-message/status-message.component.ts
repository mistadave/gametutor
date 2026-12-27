import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { IconName } from '../icon/icons';

@Component({
  selector: 'app-status-message',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
})
export class StatusMessageComponent {
  readonly kind = input.required<'loading' | 'empty' | 'error'>();
  readonly heading = input<string>('');
  readonly text = input<string>('');
  readonly headingLevel = input<1 | 2 | 3>(2);
  readonly icon = input<IconName>('gamepad');
}
