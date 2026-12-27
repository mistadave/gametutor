import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'button[appButton], a[appButton]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
})
export class ButtonComponent {
  readonly variant = input<'primary' | 'secondary'>('secondary');
}
