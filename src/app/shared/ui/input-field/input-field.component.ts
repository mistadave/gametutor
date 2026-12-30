import { ChangeDetectionStrategy, Component, computed, ElementRef, input, model, viewChild } from '@angular/core';
import { FormValueControl, ValidationError } from '@angular/forms/signals';

let lastId = 0;

/**
 * The one labelled input field, alone or with `[formField]`. A leading symbol is projected.
 *
 * It reports no `touch`, so a form marks it as touched only on submit: errors show after the first
 * try to submit and then follow every change.
 */
@Component({
  selector: 'app-input-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label [for]="id" [class.visually-hidden]="hideLabel()">{{ label() }}</label>
    <div class="control">
      <span class="symbol"><ng-content /></span>
      <input
        #field
        [id]="id"
        [type]="type()"
        [value]="value()"
        [readOnly]="readonly()"
        [attr.name]="name() || null"
        [attr.autocomplete]="autocomplete() || null"
        [attr.placeholder]="placeholder() || null"
        [attr.maxlength]="maxlength() ?? null"
        [attr.autocapitalize]="plain() ? 'none' : null"
        [attr.spellcheck]="plain() ? 'false' : null"
        [attr.aria-required]="required() ? 'true' : null"
        [attr.aria-invalid]="message() ? 'true' : null"
        [attr.aria-describedby]="describedBy()"
        (input)="typed($event)"
      />
    </div>
    @if (hint()) {
      <p class="hint" [id]="id + '-hint'">{{ hint() }}</p>
    }
    @if (message()) {
      <p class="error" [id]="id + '-error'">{{ message() }}</p>
    }
  `,
  styleUrl: './input-field.component.scss',
})
export class InputFieldComponent implements FormValueControl<string> {
  readonly label = input.required<string>();
  /** For fields whose purpose is plain to see: only screen readers get the label. */
  readonly hideLabel = input<boolean>(false);
  readonly type = input<'text' | 'search' | 'email' | 'password' | 'url'>('text');
  /** The text as typed; `valueChange` reports every input. */
  readonly value = model<string>('');
  readonly placeholder = input<string>('');
  readonly name = input<string>('');
  readonly autocomplete = input<string>('');
  readonly hint = input<string>('');
  /** An error from outside, for example from the server. It wins over the errors of the form. */
  readonly error = input<string>('');
  readonly maxlength = input<number>();
  /** For names and addresses: no capital at the start and no spelling marks. */
  readonly plain = input<boolean>(false);
  readonly required = input<boolean>(false);
  readonly readonly = input<boolean>(false);
  readonly touched = input<boolean>(false);
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);

  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');

  protected readonly id = `app-input-field-${++lastId}`;
  protected readonly message = computed(
    () => this.error() || (this.touched() ? (this.errors()[0]?.message ?? '') : ''),
  );
  protected readonly describedBy = computed(
    () =>
      [this.hint() && `${this.id}-hint`, this.message() && `${this.id}-error`].filter(Boolean).join(' ') ||
      null,
  );

  focus(options?: FocusOptions): void {
    this.field().nativeElement.focus(options);
  }

  protected typed(event: Event): void {
    this.value.set((event.target as HTMLInputElement).value);
  }
}
