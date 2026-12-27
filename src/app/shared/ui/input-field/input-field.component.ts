import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-input-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
})
export class InputFieldComponent {
  readonly label = input.required<string>();
  readonly type = input<'text' | 'search'>('text');
  readonly value = input<string>('');
  readonly placeholder = input<string>('');
  readonly valueChange = output<string>();
}
