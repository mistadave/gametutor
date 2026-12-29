import { ChangeDetectionStrategy, Component, computed, ElementRef, input, model, viewChild } from '@angular/core';
import { FormValueControl, ValidationError } from '@angular/forms/signals';

let lastId = 0;

/** The one labelled multi-line text field, alone or with `[formField]`. */
@Component({
  selector: 'app-text-area',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label [for]="id">{{ label() }}</label>
    <textarea
      #field
      [id]="id"
      [rows]="rows()"
      [value]="value()"
      [attr.maxlength]="maxlength() ?? null"
      [attr.aria-required]="required() ? 'true' : null"
      [attr.aria-invalid]="message() ? 'true' : null"
      [attr.aria-describedby]="describedBy()"
      (input)="typed($event)"
    ></textarea>
    @if (hint()) {
      <p class="hint" [id]="id + '-hint'">{{ hint() }}</p>
    }
    @if (message()) {
      <p class="error" [id]="id + '-error'">{{ message() }}</p>
    }
  `,
  styleUrl: './text-area.component.scss',
})
export class TextAreaComponent implements FormValueControl<string> {
  readonly label = input.required<string>();
  readonly value = model<string>('');
  readonly rows = input<number>(4);
  readonly maxlength = input<number>();
  readonly hint = input<string>('');
  /** An error from outside. It wins over the errors of the form. */
  readonly error = input<string>('');
  readonly required = input<boolean>(false);
  readonly touched = input<boolean>(false);
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);

  private readonly field = viewChild.required<ElementRef<HTMLTextAreaElement>>('field');

  protected readonly id = `app-text-area-${++lastId}`;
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
    this.value.set((event.target as HTMLTextAreaElement).value);
  }
}
