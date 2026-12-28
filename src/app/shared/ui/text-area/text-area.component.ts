import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { FormValueControl, ValidationError } from '@angular/forms/signals';

/** The one labelled multi-line text field, alone or with `[formField]`. */
@Component({
  selector: 'app-text-area',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
  styleUrl: './text-area.component.scss',
})
export class TextAreaComponent implements FormValueControl<string> {
  readonly label = input.required<string>();
  readonly value = model<string>('');
  readonly rows = input<number>(4);
  readonly maxlength = input<number>();
  readonly hint = input<string>('');
  readonly error = input<string>('');
  readonly required = input<boolean>(false);
  readonly touched = input<boolean>(false);
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);

  focus(options?: FocusOptions): void {
    void options;
  }
}
