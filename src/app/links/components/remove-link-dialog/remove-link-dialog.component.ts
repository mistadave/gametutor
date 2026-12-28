import { Component, input, output } from '@angular/core';

import { LinksProblem } from '../../data/links.api';
import { TutorialLink } from '../../model/link';

@Component({
  selector: 'app-remove-link-dialog',
  template: '<dialog></dialog>',
})
export class RemoveLinkDialogComponent {
  readonly link = input<TutorialLink | null>(null);
  readonly removed = output<TutorialLink>();
  readonly refused = output<LinksProblem>();
  readonly closed = output<void>();
}
