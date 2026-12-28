import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { LinksProblem } from '../../data/links.api';
import { OwnLink } from '../../model/link';

/** Asks before a link is deleted for good. It is open while it has a link. */
@Component({
  selector: 'app-delete-link-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
})
export class DeleteLinkDialogComponent {
  readonly link = input<OwnLink | null>(null);
  readonly deleted = output<OwnLink>();
  readonly refused = output<LinksProblem>();
  readonly closed = output<void>();
}
