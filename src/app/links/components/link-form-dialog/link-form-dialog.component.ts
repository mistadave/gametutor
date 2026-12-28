import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';

/** The form for adding a link to a game. */
@Component({
  selector: 'app-link-form-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
})
export class LinkFormDialogComponent {
  readonly slug = input.required<string>();
  readonly gameName = input.required<string>();
  readonly open = model(false);
  readonly added = output<{ id: string }>();
  readonly closed = output<void>();
}
