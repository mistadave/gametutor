import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { FormValueControl, ValidationError } from '@angular/forms/signals';

/** The one labelled select field, alone or with `[formField]`. */
@Component({
  selector: 'app-select-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
})
export class SelectFieldComponent implements FormValueControl<string> {
  readonly label = input.required<string>();
  readonly options = input.required<readonly { value: string; label: string }[]>();
  readonly value = model<string>('');
  readonly placeholder = input<string>('');
  readonly error = input<string>('');
  readonly required = input<boolean>(false);
  readonly touched = input<boolean>(false);
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);

  focus(): void {}
}
