import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ButtonComponent } from '../shared/ui/button/button.component';
import { StatusMessageComponent } from '../shared/ui/status-message/status-message.component';

// Fixed text only: the address comes from whoever made the link and is never shown.
@Component({
  selector: 'app-not-found',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ButtonComponent, StatusMessageComponent],
  template: `
    <app-status-message
      kind="empty"
      icon="search"
      heading="Page not found"
      text="There is no page at this address."
      [headingLevel]="1"
    >
      <a appButton variant="primary" routerLink="/games">Back to games</a>
    </app-status-message>
  `,
})
export class NotFoundComponent {}
