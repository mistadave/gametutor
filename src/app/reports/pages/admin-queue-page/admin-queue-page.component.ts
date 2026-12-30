import { ChangeDetectionStrategy, Component } from '@angular/core';

import { OpenReportsComponent } from '../../components/open-reports/open-reports.component';

/** Everything that waits for the admin. */
@Component({
  selector: 'app-admin-queue-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [OpenReportsComponent],
  template: `
    <h1>Admin queue</h1>
    <app-open-reports />
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--space-2xl);
    }

    h1 {
      margin: 0;
    }
  `,
})
export class AdminQueuePageComponent {}
