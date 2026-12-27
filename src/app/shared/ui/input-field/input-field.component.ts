import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { FormValueControl, ValidationError } from '@angular/forms/signals';

let lastId = 0;

/** The one labelled input field. A leading symbol is projected. */
@Component({
  selector: 'app-input-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label [for]="id">{{ label() }}</label>
    <div class="control">
      <span class="symbol"><ng-content /></span>
      <input
        [id]="id"
        [type]="type()"
        [value]="value()"
        [attr.placeholder]="placeholder() || null"
        (input)="typed($event)"
      />
    </div>
  `,
  styleUrl: './input-field.component.scss',
})
export class InputFieldComponent implements FormValueControl<string> {
  readonly label = input.required<string>();
  readonly type = input<'text' | 'search' | 'email' | 'password'>('text');
  /** The text as typed; `valueChange` reports every input. */
  readonly value = model<string>('');
  readonly placeholder = input<string>('');
  readonly name = input<string>('');
  readonly autocomplete = input<string>('');
  readonly hint = input<string>('');
  readonly error = input<string>('');
  readonly maxlength = input<number>();
  readonly plain = input<boolean>(false);
  readonly required = input<boolean>(false);
  readonly readonly = input<boolean>(false);
  readonly touched = input<boolean>(false);
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);

  protected readonly id = `app-input-field-${++lastId}`;

  protected typed(event: Event): void {
    this.value.set((event.target as HTMLInputElement).value);
  }

  focus(_options?: FocusOptions): void {}
}
