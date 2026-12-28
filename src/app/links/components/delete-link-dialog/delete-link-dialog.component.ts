import { ChangeDetectionStrategy, Component, inject, input, linkedSignal, output } from '@angular/core';

import { SessionService } from '@core/session.service';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { DialogComponent } from '@shared/ui/dialog/dialog.component';
import { NoticeComponent } from '@shared/ui/notice/notice.component';
import { LinksApi, LinksProblem, NOT_ANSWERED, problemOf, RefusedChange } from '../../data/links.api';
import { OwnLink } from '../../model/link';

const SENTENCES: Partial<Record<LinksProblem, string>> = {
  linkRemoved: "The admin has removed this link, so it can't be deleted.",
  noSuchLink: "This link has been removed or deleted, so it can't be changed.",
};

/** Asks before a link is deleted for good. It is open while it has a link. */
@Component({
  selector: 'app-delete-link-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, DialogComponent, NoticeComponent],
  template: `
    <app-dialog heading="Delete this link?" [open]="open()" (closed)="closed.emit()">
      @if (link(); as own) {
        <!-- One block, so that the empty line takes no gap of the dialog. -->
        <div>
          <p>"{{ own.title }}" is deleted for good. Anyone can add the same address again.</p>
          <!-- In the page before it has a text, or the text would not be read out. -->
          <p role="status">{{ pending() ? "The deletion is on its way and can't be stopped." : '' }}</p>
        </div>
        @if (problem()) {
          <app-notice kind="alert" role="alert"><p>{{ problem() }}</p></app-notice>
        }
        <div class="actions">
          <button appButton variant="danger" type="button" [attr.aria-disabled]="pending() || null" (click)="confirm(own)">
            {{ pending() ? 'Deleting…' : 'Delete link' }}
          </button>
          <!-- The safe button has the focus: nothing brings a deleted link back. -->
          <button appButton type="button" autofocus (click)="open.set(false)">{{ pending() ? 'Close' : 'Keep link' }}</button>
        </div>
      }
    </app-dialog>
  `,
})
export class DeleteLinkDialogComponent {
  private readonly api = inject(LinksApi);
  private readonly session = inject(SessionService);

  readonly link = input<OwnLink | null>(null);
  /** The database has deleted it, also if the dialog was closed meanwhile. */
  readonly deleted = output<OwnLink>();
  /** Why it was not deleted. `notAllowed` only when the right is gone. */
  readonly refused = output<RefusedChange>();
  readonly closed = output<void>();

  protected readonly open = linkedSignal(() => this.link() !== null);
  // Both start over with the next link.
  protected readonly pending = linkedSignal(() => (this.link(), false));
  protected readonly problem = linkedSignal(() => (this.link(), ''));

  protected async confirm(link: OwnLink): Promise<void> {
    if (this.pending()) return;
    this.pending.set(true);
    this.problem.set('');
    try {
      await this.api.deleteLink(link.id);
      this.deleted.emit(link);
      // An answer that comes late must not close the question about another link.
      if (this.link() === link) this.open.set(false);
    } catch (error) {
      const problem = problemOf(error);
      if (problem === 'notAllowed') return this.checkRight(link);
      this.refused.emit({ id: link.id, problem });
      this.explain(link, SENTENCES[problem] ?? NOT_ANSWERED);
    }
  }

  /** The database refused the right to delete, of which the session may not know yet. */
  private async checkRight(link: OwnLink): Promise<void> {
    await this.session.refresh();
    const { status } = this.session.state();
    if (status === 'member' || status === 'admin') return this.explain(link, NOT_ANSWERED);
    this.refused.emit({ id: link.id, problem: 'notAllowed' });
    this.open.set(false);
  }

  private explain(link: OwnLink, text: string): void {
    if (this.link() !== link) return;
    this.problem.set(text);
    this.pending.set(false);
  }
}
