import {
  afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, Injector, output, signal,
  viewChild,
} from '@angular/core';

import { SessionService } from '@core/session.service';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { DialogComponent } from '@shared/ui/dialog/dialog.component';
import { NoticeComponent } from '@shared/ui/notice/notice.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { TextAreaComponent } from '@shared/ui/text-area/text-area.component';
import { GameStore, genreLabels, platformInfos } from '../../../catalogue';
import {
  type PendingProposal, ProposalError, type ProposalPage, PROPOSALS_PAGE, ProposalsApi,
} from '../../data/proposals.api';
import { PROPOSAL_STATUS_LABEL } from '../../model/proposal';

const NOT_SAVED = "This change couldn't be saved. Try again.";
const STALE = 'This item has already been handled. The queue has been updated.';
const BAD_REASON = 'Enter a reason of 1 to 200 characters.';

/** The section "Pending game proposals" of the admin queue. */
@Component({
  selector: 'app-review-proposals-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, DialogComponent, NoticeComponent, StatusMessageComponent, TextAreaComponent],
  templateUrl: './review-proposals-page.component.html',
  styleUrl: './review-proposals-page.component.scss',
})
export class ReviewProposalsPageComponent {
  private readonly games = inject(GameStore);
  private readonly api = inject(ProposalsApi);
  private readonly session = inject(SessionService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');
  private readonly editor = viewChild(TextAreaComponent);

  /** The number of pending proposals, or null while it is not known. */
  readonly totalChange = output<number | null>();
  /** A confirmed decision, in words for the admin. The new total is reported before. */
  readonly decided = output<string>();

  protected readonly page = signal<ProposalPage | null>(null);
  protected readonly state = signal<'loading' | 'ready' | 'failed'>('loading');
  protected readonly loadingMore = signal(false);
  protected readonly moreFailed = signal(false);
  protected readonly rejectTarget = signal<PendingProposal | null>(null);
  protected readonly reason = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly reasonError = signal('');
  protected readonly notice = signal('');
  protected readonly genres = genreLabels;

  private request = new AbortController();
  private readonly decision = new AbortController();
  /** What to do when the dialog of a confirmed decision is closed. No text: another decision came first. */
  private confirmed?: { row: number; text: string | null };

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.request.abort();
      this.decision.abort();
    });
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
      const next = await this.api.pending(shown.proposals.length, PROPOSALS_PAGE, signal);
      // A fresh read has replaced the list meanwhile.
      if (signal.aborted) return;
      const proposals = [...shown.proposals, ...next.proposals];
      this.page.set({ proposals, total: next.total });
      this.totalChange.emit(next.total);
      // The button disappears with the last page.
      if (proposals.length >= next.total) this.focusRow(shown.proposals.length);
    } catch (error) {
      if (signal.aborted) return;
      this.checkRight(error);
      this.moreFailed.set(true);
    } finally {
      this.loadingMore.set(false);
    }
  }

  protected askToReject(game: PendingProposal): void {
    if (this.busy()) return;
    this.error.set('');
    this.reasonError.set('');
    this.notice.set('');
    this.reason.set('');
    this.rejectTarget.set(game);
  }

  protected reject(event: Event): void {
    event.preventDefault();
    const game = this.rejectTarget();
    if (!game || this.busy()) return;
    const reason = this.reason().trim();
    if (!reason || [...reason].length > 200) {
      this.reasonError.set(BAD_REASON);
      this.editor()?.focus();
      return;
    }
    void this.decide(game, reason);
  }

  protected closeRejection(): void {
    this.rejectTarget.set(null);
  }

  protected dialogClosed(): void {
    this.closeRejection();
    this.finish();
  }

  protected async decide(game: PendingProposal, reason: string | null): Promise<void> {
    if (this.busy() || this.session.state().status !== 'admin') return;
    const { signal } = this.decision;
    this.busy.set(true);
    this.error.set('');
    this.reasonError.set('');
    this.notice.set('');
    try {
      let text: string | null = null;
      try {
        const status = await this.api.review(game.id, reason, signal);
        if (signal.aborted) return;
        if (status === 'approved') this.games.refresh();
        text = `${game.name}: ${PROPOSAL_STATUS_LABEL[status]}.`;
      } catch (error) {
        if (signal.aborted) return;
        if (!(error instanceof ProposalError && error.problem === 'stale')) {
          this.refused(error);
          return;
        }
      }
      // The row that follows moves up to this place.
      const row = this.page()?.proposals.findIndex(({ id }) => id === game.id) ?? 0;
      await this.read();
      if (signal.aborted) return;
      this.confirmed = { row, text };
      // Escape may have closed the dialog already.
      if (this.rejectTarget()) this.closeRejection();
      else this.finish();
    } finally {
      this.busy.set(false);
    }
  }

  protected platforms(game: PendingProposal): string {
    return platformInfos(game).map(({ label }) => label).join(', ');
  }

  private refused(error: unknown): void {
    this.checkRight(error);
    if (error instanceof ProposalError && error.problem === 'invalidReason' && this.rejectTarget()) {
      this.reasonError.set(BAD_REASON);
      this.editor()?.focus();
      return;
    }
    this.error.set(NOT_SAVED);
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
      const size = Math.max(PROPOSALS_PAGE, this.page()?.proposals.length ?? 0);
      const page = await this.api.pending(0, size, signal);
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
    const { row, text } = this.confirmed;
    this.confirmed = undefined;
    this.focusRow(row);
    if (text === null) this.notice.set(STALE);
    else this.decided.emit(text);
  }

  /** The first action of the row there or of the last one; the heading when there is no row. */
  private focusRow(index: number): void {
    afterNextRender(() => {
      const rows = this.host.nativeElement.querySelectorAll('li');
      const action = rows[Math.min(index, rows.length - 1)]?.querySelector<HTMLElement>('a, button');
      (action ?? this.heading().nativeElement).focus();
    }, { injector: this.injector });
  }

  /** The session may not know yet that this person is no longer the admin. */
  private checkRight(error: unknown): void {
    if (error instanceof ProposalError && error.problem === 'notAllowed') void this.session.refresh();
  }
}
