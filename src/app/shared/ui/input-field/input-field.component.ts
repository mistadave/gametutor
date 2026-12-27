import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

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
export class InputFieldComponent {
  readonly label = input.required<string>();
  readonly type = input<'text' | 'search'>('text');
  readonly value = input<string>('');
  readonly placeholder = input<string>('');
  /** The text as typed, on every input. */
  readonly valueChange = output<string>();

  protected readonly id = `app-input-field-${++lastId}`;

  protected typed(event: Event): void {
    this.valueChange.emit((event.target as HTMLInputElement).value);
  }
}
