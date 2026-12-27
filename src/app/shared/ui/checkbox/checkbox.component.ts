import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { FormCheckboxControl, ValidationError } from '@angular/forms/signals';

/** The one checkbox. */
@Component({
  selector: 'app-checkbox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
})
export class CheckboxComponent implements FormCheckboxControl {
  readonly label = input.required<string>();
  readonly checked = model<boolean>(false);
  readonly required = input<boolean>(false);
  readonly error = input<string>('');
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);
  readonly touched = input<boolean>(false);

  focus(_options?: FocusOptions): void {}
}
