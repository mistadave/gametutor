import {
  afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, Injector, output, signal,
  viewChild,
} from '@angular/core';
import { form, FormField, FormRoot, required, validate } from '@angular/forms/signals';

import { SessionService } from '@core/session.service';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { DialogComponent } from '@shared/ui/dialog/dialog.component';
import { NoticeComponent } from '@shared/ui/notice/notice.component';
import { InputFieldComponent } from '@shared/ui/input-field/input-field.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { REPORT_REASONS, ReportReason } from '../../../links';
import {
  OpenReport, REPORTS_PAGE, ReportOutcome, ReportPage, ReportsApi, ReportsError,
} from '../../data/reports.api';

const NO_REASON = 'Enter a reason. The author will see it.';
const NOT_SAVED = "This change couldn't be saved. Try again.";
const STALE = 'This item has already been handled. The queue has been updated.';

/** The section "Open reports" of the admin queue. */
@Component({
  selector: 'app-open-reports',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, DialogComponent, FormField, FormRoot, InputFieldComponent, NoticeComponent, StatusMessageComponent],
  templateUrl: './open-reports.component.html',
  styleUrl: './open-reports.component.scss',
})
export class OpenReportsComponent {
  private readonly api = inject(ReportsApi);
  private readonly session = inject(SessionService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  /** The number of open reports, or null while it is not known. */
  readonly totalChange = output<number | null>();
  /** A decision the database has confirmed. The new total is reported before. */
  readonly decided = output<'dismissed' | 'removed'>();

  protected readonly page = signal<ReportPage | null>(null);
  protected readonly state = signal<'loading' | 'ready' | 'failed'>('loading');
  protected readonly loadingMore = signal(false);
  protected readonly moreFailed = signal(false);
  /** The report the dialog asks about. */
  protected readonly target = signal<{ report: OpenReport; action: 'dismiss' | 'remove' } | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly reasonError = signal('');
  protected readonly notice = signal('');

  private readonly data = signal({ reason: '' });
  protected readonly removeForm = form(
    this.data,
    (path) => {
      required(path.reason, { message: NO_REASON });
      validate(path.reason, ({ value }) => (value().trim() ? undefined : { kind: 'rule', message: NO_REASON }));
    },
    {
      submission: {
        action: async () => void this.decide(),
        onInvalid: (tree) => tree.reason().focusBoundControl(),
      },
    },
  );

  private request = new AbortController();
  /** The report the written reason belongs to. */
  private reasonFor = '';
  /** What to do when the dialog of a confirmed decision is closed. */
  private confirmed?: { row: number; outcome: ReportOutcome };

  constructor() {
    this.destroyRef.onDestroy(() => this.request.abort());
    void this.read();
  }

  protected reload(): void {
    // The pressed button disappears with the error box.
    this.heading().nativeElement.focus({ preventScroll: true });
    void this.read();
  }

  protected async loadMore(): Promise<void> {
    const shown = this.page();
    if (!shown || this.state() !== 'ready' || this.loadingMore()) return;
    const { signal } = this.request;
    this.loadingMore.set(true);
    this.moreFailed.set(false);
    try {
      const next = await this.api.openReports(shown.reports.length, REPORTS_PAGE, signal);
      // A fresh read has replaced the list meanwhile.
      if (signal.aborted) return;
      const reports = [...shown.reports, ...next.reports];
      this.page.set({ reports, total: next.total });
      this.totalChange.emit(next.total);
      // The button disappears with the last page.
      if (reports.length >= next.total) this.focusRow(shown.reports.length);
    } catch (error) {
      if (signal.aborted) return;
      this.checkRight(error);
      this.moreFailed.set(true);
    } finally {
      this.loadingMore.set(false);
    }
  }

  protected ask(report: OpenReport, action: 'dismiss' | 'remove'): void {
    if (this.busy()) return;
    this.error.set('');
    this.reasonError.set('');
    this.notice.set('');
    // A reason stays for its report, also after "Keep link".
    if (action === 'remove' && this.reasonFor !== report.id) {
      this.reasonFor = report.id;
      this.removeForm().reset({ reason: '' });
    }
    this.target.set({ report, action });
  }

  protected keep(): void {
    if (!this.busy()) this.target.set(null);
  }

  protected async decide(): Promise<void> {
    const chosen = this.target();
    if (!chosen || this.busy()) return;
    const { report, action } = chosen;
    this.busy.set(true);
    this.error.set('');
    this.reasonError.set('');
    try {
      const reason = action === 'remove' ? this.data().reason.trim() : undefined;
      const outcome = await this.api.resolve(report.id, action, reason);
      if (this.destroyRef.destroyed) return;
      // The row that follows moves up to this place. A removal takes all rows of its link.
      const reports = this.page()?.reports ?? [];
      const row = reports.slice(0, reports.findIndex(({ id }) => id === report.id))
        .filter(({ linkId }) => outcome !== 'removed' || linkId !== report.linkId).length;
      await this.read();
      if (this.destroyRef.destroyed) return;
      this.confirmed = { row, outcome };
      // Escape may have closed the dialog already.
      if (this.target()) this.target.set(null);
      else this.finish();
    } catch (error) {
      if (this.destroyRef.destroyed) return;
      this.checkRight(error);
      if (error instanceof ReportsError && error.problem === 'invalidReason') this.reasonError.set(NO_REASON);
      else this.error.set(NOT_SAVED);
    } finally {
      this.busy.set(false);
    }
  }

  protected dialogClosed(): void {
    this.target.set(null);
    this.finish();
  }

  protected reasonLabel(reason: ReportReason): string {
    return REPORT_REASONS.find(({ value }) => value === reason)!.label;
  }

  /** Reads the list from the start, as far as it is shown. */
  private async read(): Promise<void> {
    this.request.abort();
    this.request = new AbortController();
    const { signal } = this.request;
    this.state.set('loading');
    this.moreFailed.set(false);
    this.totalChange.emit(null);
    try {
      const size = Math.max(REPORTS_PAGE, this.page()?.reports.length ?? 0);
      const page = await this.api.openReports(0, size, signal);
      if (signal.aborted) return;
      this.page.set(page);
      this.state.set('ready');
      this.totalChange.emit(page.total);
    } catch (error) {
      if (signal.aborted) return;
      this.checkRight(error);
      this.state.set('failed');
    }
  }

  private finish(): void {
    if (!this.confirmed) return;
    const { row, outcome } = this.confirmed;
    this.confirmed = undefined;
    this.focusRow(row);
    if (outcome === 'already_handled') this.notice.set(STALE);
    else this.decided.emit(outcome);
  }

  /** The first action of the row there or of the last one; the heading when there is no row. */
  private focusRow(index: number): void {
    afterNextRender(() => {
      const rows = this.host.nativeElement.querySelectorAll('li');
      const action = rows[Math.min(index, rows.length - 1)]?.querySelector('button');
      (action ?? this.heading().nativeElement).focus();
    }, { injector: this.injector });
  }

  /** The session may not know yet that this person is no longer the admin. */
  private checkRight(error: unknown): void {
    if (error instanceof ReportsError && error.problem === 'notAllowed') void this.session.refresh();
  }
}
