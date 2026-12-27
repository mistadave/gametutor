import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { IconComponent } from '../icon/icon.component';
import { IconName } from '../icon/icons';

/** The one box for loading, empty and failed states. An action such as a button is projected. */
@Component({
  selector: 'app-status-message',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  host: {
    '[attr.role]': "kind() === 'error' ? 'alert' : 'status'",
    '[class.error]': "kind() === 'error'",
  },
  templateUrl: './status-message.component.html',
  styleUrl: './status-message.component.scss',
})
export class StatusMessageComponent {
  readonly kind = input.required<'loading' | 'empty' | 'error'>();
  readonly heading = input<string>('');
  readonly text = input<string>('');
  readonly headingLevel = input<1 | 2 | 3>(2);
  /** For kind 'empty' only: an error always shows the warning sign. */
  readonly icon = input<IconName>('gamepad');

  focusHeading(): void {}
}
