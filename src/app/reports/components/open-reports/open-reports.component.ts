import { ChangeDetectionStrategy, Component, effect, ElementRef, inject, resource, viewChild } from '@angular/core';

import { SessionService } from '@core/session.service';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { REPORT_REASONS, ReportReason } from '../../../links';
import { ReportsApi, ReportsError } from '../../data/reports.api';

/** The section "Open reports" of the admin queue. */
@Component({
  selector: 'app-open-reports',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, StatusMessageComponent],
  template: `
    <section aria-labelledby="open-reports-heading">
      <h2 #heading id="open-reports-heading" tabindex="-1">Open reports</h2>
      @if (reports.isLoading()) {
        <app-status-message kind="loading" text="Loading reports…" />
      } @else if (reports.error()) {
        <app-status-message kind="error" text="Reports couldn't be loaded.">
          <button appButton type="button" (click)="reload()">Reload reports</button>
        </app-status-message>
      } @else if (reports.value(); as list) {
        @if (!list.length) {
          <app-status-message kind="empty" text="There are no open reports." />
        } @else {
          <ul>
            @for (report of list; track report.id) {
              <li>
                <h3>{{ report.linkTitle }}</h3>
                <p>{{ report.gameName }}</p>
                <p>{{ reasonLabel(report.reason) }}</p>
                @if (report.note) {
                  <p class="note">{{ report.note }}</p>
                }
              </li>
            }
          </ul>
        }
      }
    </section>
  `,
  styleUrl: './open-reports.component.scss',
})
export class OpenReportsComponent {
  private readonly api = inject(ReportsApi);
  private readonly session = inject(SessionService);
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  protected readonly reports = resource({ loader: ({ abortSignal }) => this.api.openReports(abortSignal) });

  constructor() {
    effect(() => {
      const error = this.reports.error();
      // The session may not know yet that this person is no longer the admin.
      if (error instanceof ReportsError && error.problem === 'notAllowed') void this.session.refresh();
    });
  }

  protected reload(): void {
    // The pressed button disappears with the error box.
    this.heading().nativeElement.focus({ preventScroll: true });
    this.reports.reload();
  }

  protected reasonLabel(reason: ReportReason): string {
    return REPORT_REASONS.find(({ value }) => value === reason)!.label;
  }
}
