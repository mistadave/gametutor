import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { IconComponent } from '../icon/icon.component';

/** A compact box for a notice inside a page. Text and actions are projected. */
@Component({
  selector: 'app-notice',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  // No role: whoever uses the box knows whether it has to be announced.
  host: { '[class.alert]': "kind() === 'alert'" },
  template: `
    @if (kind() === 'alert') {
      <app-icon name="warning-diamond" />
    }
    <div class="body">
      @if (heading()) {
        <strong>{{ heading() }}</strong>
      }
      <ng-content />
    </div>
  `,
  styleUrl: './notice.component.scss',
})
export class NoticeComponent {
  readonly kind = input.required<'info' | 'alert'>();
  readonly heading = input<string>('');
}
