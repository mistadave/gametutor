import { ChangeDetectionStrategy, Component, computed, ElementRef, input, model, viewChild } from '@angular/core';
import { FormCheckboxControl, ValidationError } from '@angular/forms/signals';

let lastId = 0;

/** The one checkbox, alone or with `[formField]`. Like the text field it reports no `touch`. */
@Component({
  selector: 'app-checkbox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label [for]="id">
      <input
        #box
        type="checkbox"
        [id]="id"
        [checked]="checked()"
        [attr.aria-required]="required() ? 'true' : null"
        [attr.aria-invalid]="message() ? 'true' : null"
        [attr.aria-describedby]="message() ? id + '-error' : null"
        (change)="toggled($event)"
      />
      <span>{{ label() }}</span>
    </label>
    @if (message()) {
      <p class="error" [id]="id + '-error'">{{ message() }}</p>
    }
  `,
  styleUrl: './checkbox.component.scss',
})
export class CheckboxComponent implements FormCheckboxControl {
  readonly label = input.required<string>();
  readonly checked = model<boolean>(false);
  readonly required = input<boolean>(false);
  /** An error from outside. It wins over the errors of the form. */
  readonly error = input<string>('');
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);
  readonly touched = input<boolean>(false);

  private readonly box = viewChild.required<ElementRef<HTMLInputElement>>('box');

  protected readonly id = `app-checkbox-${++lastId}`;
  protected readonly message = computed(
    () => this.error() || (this.touched() ? (this.errors()[0]?.message ?? '') : ''),
  );

  focus(options?: FocusOptions): void {
    this.box().nativeElement.focus(options);
  }

  protected toggled(event: Event): void {
    this.checked.set((event.target as HTMLInputElement).checked);
  }
}
