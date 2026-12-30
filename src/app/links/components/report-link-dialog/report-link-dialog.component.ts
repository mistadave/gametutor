import { ChangeDetectionStrategy, Component, inject, input, linkedSignal, output, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';

import { SessionService } from '@core/session.service';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { DialogComponent } from '@shared/ui/dialog/dialog.component';
import { NoticeComponent } from '@shared/ui/notice/notice.component';
import { SelectFieldComponent } from '@shared/ui/select-field/select-field.component';
import { TextAreaComponent } from '@shared/ui/text-area/text-area.component';
import { LinksApi, problemOf } from '../../data/links.api';
import { REPORT_REASONS, ReportReason, TutorialLink } from '../../model/link';

const NOT_SENT = "Your report couldn't be sent. Try again.";
const LINK_GONE = "This link is no longer listed, so it can't be reported.";

/** Asks a member why a link is bad. It is open while it has a link. */
@Component({
  selector: 'app-report-link-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent, DialogComponent, FormField, FormRoot, NoticeComponent, SelectFieldComponent, TextAreaComponent,
  ],
  template: `
    <app-dialog heading="Report link" [open]="open()" (closed)="close()">
      @if (link(); as bad) {
        <p>"{{ bad.title }}"</p>
        <form class="form" [formRoot]="reportForm">
          <!-- The first field of the dialog, so the browser gives it the focus. -->
          <app-select-field label="Reason" placeholder="Choose a reason" [options]="reasons" [formField]="reportForm.reason" />
          <app-text-area label="Note (optional)" [maxlength]="500" [formField]="reportForm.note" />
          @if (problem()) {
            <app-notice kind="alert" role="alert"><p>{{ problem() }}</p></app-notice>
          }
          <div class="actions">
            <button appButton variant="primary" type="submit" [attr.aria-disabled]="pending() || null">
              {{ pending() ? 'Sending report…' : 'Report link' }}
            </button>
            <button appButton type="button" (click)="open.set(false)">Close report form</button>
          </div>
        </form>
      }
    </app-dialog>
  `,
})
export class ReportLinkDialogComponent {
  private readonly api = inject(LinksApi);
  private readonly session = inject(SessionService);

  readonly link = input<TutorialLink | null>(null);
  readonly sent = output<void>();
  /** The database no longer has the link for the public. */
  readonly gone = output<void>();
  readonly closed = output<{ sending: boolean }>();

  protected readonly reasons = REPORT_REASONS;
  protected readonly open = linkedSignal(() => this.link() !== null);
  // Both start over with the next link.
  protected readonly pending = linkedSignal(() => (this.link(), false));
  protected readonly problem = linkedSignal(() => (this.link(), ''));
  /** Counts the closings: an answer to a form that was closed is too late. */
  private closings = 0;
  /** A report is under way in the form that is open. */
  private sending = false;

  private readonly data = signal({ reason: '', note: '' });

  protected readonly reportForm = form(
    this.data,
    (path) => {
      required(path.reason, { message: 'Choose a reason.' });
    },
    {
      submission: {
        // Not waited for: the form would stay "submitting" for the next link.
        action: async () => void this.send(),
        onInvalid: (tree) => tree.reason().focusBoundControl(),
      },
    },
  );

  protected close(): void {
    const sending = this.sending;
    this.sending = false;
    this.closings++;
    this.reportForm().reset({ reason: '', note: '' });
    this.closed.emit({ sending });
  }

  private async send(): Promise<void> {
    const link = this.link();
    if (!link || this.pending()) return;
    const closings = this.closings;
    const reader = this.session.state().userId;
    const late = () =>
      closings !== this.closings || link !== this.link() || reader !== this.session.state().userId;
    this.sending = true;
    this.pending.set(true);
    this.problem.set('');
    try {
      const { reason, note } = this.data();
      await this.api.reportLink(link.id, reason as ReportReason, note);
      if (late()) return;
      this.sending = false;
      this.sent.emit();
      this.open.set(false);
    } catch (error) {
      if (late()) return;
      this.sending = false;
      const problem = problemOf(error);
      // The session may not know yet that this person may no longer report.
      if (problem === 'notAllowed') void this.session.refresh();
      const gone = problem === 'linkRemoved' || problem === 'noSuchLink';
      if (gone) this.gone.emit();
      this.problem.set(gone ? LINK_GONE : NOT_SENT);
      this.pending.set(false);
    }
  }
}
