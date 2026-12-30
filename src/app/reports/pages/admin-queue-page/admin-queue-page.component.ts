import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal, WritableSignal } from '@angular/core';

import { SessionService } from '@core/session.service';
import { ReviewProposalsPageComponent } from '../../../proposals';
import { OpenReportsComponent } from '../../components/open-reports/open-reports.component';

const OUTCOMES = { dismissed: 'Report dismissed.', removed: 'Link removed.' };

/** Everything that waits for the admin. Each section reads, decides and retries on its own. */
@Component({
  selector: 'app-admin-queue-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [OpenReportsComponent, ReviewProposalsPageComponent],
  template: `
    @if (isAdmin()) {
      <header>
        <h1>Admin queue</h1>
        <p class="total">{{ summary() || 'The total is unavailable until both lists load.' }}</p>
        <p role="status">{{ announcement() }}</p>
      </header>
      <app-open-reports (totalChange)="count(reports, $event)" (decided)="announce(outcomes[$event])" />
      <app-review-proposals-page (totalChange)="count(proposals, $event)" (decided)="announce($event)" />
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--space-2xl);
    }

    header {
      display: flex;
      flex-direction: column;
      gap: var(--space-md);
    }

    h1,
    p {
      margin: 0;
    }

    [role='status']:empty {
      position: absolute;
    }
  `,
})
export class AdminQueuePageComponent {
  private readonly session = inject(SessionService);
  protected readonly outcomes = OUTCOMES;
  protected readonly isAdmin = computed(() => this.session.state().status === 'admin');

  // All three are empty again as soon as the person is no longer the admin.
  protected readonly reports = linkedSignal({ source: this.isAdmin, computation: (): number | null => null });
  protected readonly proposals = linkedSignal({ source: this.isAdmin, computation: (): number | null => null });
  /** The last confirmed decision, for the screen reader. */
  protected readonly announcement = linkedSignal({ source: this.isAdmin, computation: () => '' });

  /** Both totals as one line, or nothing while one of them is not known. */
  protected readonly summary = computed(() => {
    const reports = this.reports();
    const proposals = this.proposals();
    if (reports === null || proposals === null) return '';
    const total = reports + proposals;
    return `${total} ${total === 1 ? 'item' : 'items'} to review`;
  });

  protected count(section: WritableSignal<number | null>, total: number | null): void {
    section.set(total);
    // A section reads again: the same words are then new to the screen reader.
    if (total === null) this.announcement.set('');
  }

  protected announce(outcome: string): void {
    const summary = this.summary();
    this.announcement.set(summary ? `${outcome} ${summary}.` : outcome);
  }
}
