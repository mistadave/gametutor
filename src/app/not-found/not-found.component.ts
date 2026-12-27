import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ButtonComponent } from '../shared/ui/button/button.component';

// Fixed text only: the address comes from whoever made the link and is never shown.
@Component({
  selector: 'app-not-found',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ButtonComponent],
  template: `
    <h1>Page not found</h1>
    <p>There is no page at this address.</p>
    <a appButton variant="primary" routerLink="/games">Back to games</a>
  `,
})
export class NotFoundComponent {}
