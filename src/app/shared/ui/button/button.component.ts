import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** The look of every button. The element stays a native button or link. */
@Component({
  selector: 'button[appButton], a[appButton]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.primary]': "variant() === 'primary'",
    '[class.danger]': "variant() === 'danger'",
  },
  template: '<ng-content />',
  styleUrl: './button.component.scss',
})
export class ButtonComponent {
  readonly variant = input<'primary' | 'secondary' | 'danger'>('secondary');
}
