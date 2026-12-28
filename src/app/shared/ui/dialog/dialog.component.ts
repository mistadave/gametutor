import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** The one dialog. */
@Component({
  selector: 'app-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<dialog><ng-content /></dialog>',
})
export class DialogComponent {
  readonly heading = input.required<string>();
  readonly open = input<boolean>(false);
  readonly closed = output<void>();
}
