import { ChangeDetectionStrategy, Component, inject, input, linkedSignal, output, signal } from '@angular/core';
import { form, FormField, FormRoot, required, validate } from '@angular/forms/signals';

import { SessionService } from '@core/session.service';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { DialogComponent } from '@shared/ui/dialog/dialog.component';
import { InputFieldComponent } from '@shared/ui/input-field/input-field.component';
import { NoticeComponent } from '@shared/ui/notice/notice.component';
import { LinksApi, NOT_ANSWERED, problemOf, RefusedChange } from '../../data/links.api';
import { TutorialLink } from '../../model/link';

const NO_REASON = 'Enter a reason. The author will see it.';
const LINK_GONE = "This link has been removed or deleted, so it can't be changed.";

/** Asks the admin for the reason of a removal. It is open while it has a link. */
@Component({
  selector: 'app-remove-link-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, DialogComponent, FormField, FormRoot, InputFieldComponent, NoticeComponent],
  template: `
    <app-dialog heading="Remove this link?" [open]="open()" (closed)="close()">
      @if (link(); as bad) {
        <p>"{{ bad.title }}" disappears for visitors. Its author sees your reason on "My links". The address can't be added to this game again until you restore the link.</p>
        <form class="form" [formRoot]="removeForm">
          <!-- The first field of the dialog, so the browser gives it the focus. -->
          <app-input-field label="Reason" [maxlength]="200" [formField]="removeForm.reason" />
          @if (problem()) {
            <app-notice kind="alert" role="alert"><p>{{ problem() }}</p></app-notice>
          }
          <div class="actions">
            <button appButton variant="danger" type="submit" [attr.aria-disabled]="pending() || null">
              {{ pending() ? 'Removing…' : 'Remove link' }}
            </button>
            <button appButton type="button" (click)="open.set(false)">Keep link</button>
          </div>
        </form>
      }
    </app-dialog>
  `,
})
export class RemoveLinkDialogComponent {
  private readonly api = inject(LinksApi);
  private readonly session = inject(SessionService);

  readonly link = input<TutorialLink | null>(null);
  /** The database has removed it, also if the dialog was closed meanwhile. */
  readonly removed = output<TutorialLink>();
  /** Why it was not removed. `notAllowed` only when the right is gone. */
  readonly refused = output<RefusedChange>();
  readonly closed = output<void>();

  protected readonly open = linkedSignal(() => this.link() !== null);
  // Both start over with the next link.
  protected readonly pending = linkedSignal(() => (this.link(), false));
  protected readonly problem = linkedSignal(() => (this.link(), ''));

  private readonly data = signal({ reason: '' });

  protected readonly removeForm = form(
    this.data,
    (path) => {
      required(path.reason, { message: NO_REASON });
      validate(path.reason, ({ value }) => (value().trim() ? undefined : { kind: 'rule', message: NO_REASON }));
    },
    {
      submission: {
        // Not waited for: the form would stay "submitting" for the next link.
        action: async () => void this.remove(),
        onInvalid: (tree) => tree.reason().focusBoundControl(),
      },
    },
  );

  protected close(): void {
    this.removeForm().reset({ reason: '' });
    this.closed.emit();
  }

  private async remove(): Promise<void> {
    const link = this.link();
    if (!link || this.pending()) return;
    this.pending.set(true);
    this.problem.set('');
    try {
      await this.api.removeLink(link.id, this.data().reason.trim());
      this.removed.emit(link);
      // An answer that comes late must not close the question about another link.
      if (this.link() === link) this.open.set(false);
    } catch (error) {
      const problem = problemOf(error);
      if (problem === 'notAllowed') return this.checkRight(link);
      this.refused.emit({ id: link.id, problem });
      this.explain(link, problem === 'linkRemoved' || problem === 'noSuchLink' ? LINK_GONE : NOT_ANSWERED);
    }
  }

  /** The database refused the right to remove, of which the session may not know yet. */
  private async checkRight(link: TutorialLink): Promise<void> {
    await this.session.refresh();
    if (this.session.state().status === 'admin') return this.explain(link, NOT_ANSWERED);
    this.refused.emit({ id: link.id, problem: 'notAllowed' });
    this.open.set(false);
  }

  private explain(link: TutorialLink, text: string): void {
    if (this.link() !== link) return;
    this.problem.set(text);
    this.pending.set(false);
  }
}
