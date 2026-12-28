import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

export interface ShownLink {
  name: string;
  url: string;
  joined: boolean;
  earlier: boolean;
}

@Component({
  selector: 'app-link-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<dialog></dialog>',
})
export class LinkDialogComponent {
  readonly link = input<ShownLink | null>(null);
  readonly closed = output<void>();
}
