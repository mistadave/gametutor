import { ChangeDetectionStrategy, Component, computed, ElementRef, input, model, viewChild } from '@angular/core';
import { FormValueControl, ValidationError } from '@angular/forms/signals';

let lastId = 0;

/** The one labelled select field, alone or with `[formField]`. Its empty first option shows the placeholder. */
@Component({
  selector: 'app-select-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label [for]="id" [class.visually-hidden]="hideLabel()">{{ label() }}</label>
    <div class="control">
      <!-- The options carry the choice: a value on the select would be set before they exist. -->
      <select
        #field
        [id]="id"
        [attr.aria-required]="required() ? 'true' : null"
        [attr.aria-invalid]="message() ? 'true' : null"
        [attr.aria-describedby]="message() ? id + '-error' : null"
        (change)="chosen($event)"
      >
        <option value="" [selected]="value() === ''">{{ placeholder() }}</option>
        @for (option of options(); track option.value) {
          <option [value]="option.value" [selected]="option.value === value()">{{ option.label }}</option>
        }
      </select>
    </div>
    @if (message()) {
      <p class="error" [id]="id + '-error'">{{ message() }}</p>
    }
  `,
  styleUrl: './select-field.component.scss',
})
export class SelectFieldComponent implements FormValueControl<string> {
  readonly label = input.required<string>();
  /** For fields whose purpose is plain to see: only screen readers get the label. */
  readonly hideLabel = input<boolean>(false);
  readonly options = input.required<readonly { value: string; label: string }[]>();
  readonly value = model<string>('');
  readonly placeholder = input<string>('');
  /** An error from outside. It wins over the errors of the form. */
  readonly error = input<string>('');
  readonly required = input<boolean>(false);
  readonly touched = input<boolean>(false);
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);

  private readonly field = viewChild.required<ElementRef<HTMLSelectElement>>('field');

  protected readonly id = `app-select-field-${++lastId}`;
  protected readonly message = computed(
    () => this.error() || (this.touched() ? (this.errors()[0]?.message ?? '') : ''),
  );

  focus(options?: FocusOptions): void {
    this.field().nativeElement.focus(options);
  }

  protected chosen(event: Event): void {
    this.value.set((event.target as HTMLSelectElement).value);
  }
}
