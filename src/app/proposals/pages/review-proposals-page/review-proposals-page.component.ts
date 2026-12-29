import {
  ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, resource, signal, viewChild,
} from '@angular/core';

import { SessionService } from '@core/session.service';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { DialogComponent } from '@shared/ui/dialog/dialog.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { TextAreaComponent } from '@shared/ui/text-area/text-area.component';
import { GameStore, genreLabels, platformInfos } from '../../../catalogue';
import { type PendingProposal, ProposalError, ProposalsApi } from '../../data/proposals.api';
import { PROPOSAL_STATUS_LABEL } from '../../model/proposal';

@Component({
  selector: 'app-review-proposals-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, DialogComponent, StatusMessageComponent, TextAreaComponent],
  templateUrl: './review-proposals-page.component.html',
  styleUrl: './review-proposals-page.component.scss',
})
export class ReviewProposalsPageComponent {
  private readonly games = inject(GameStore);
  private readonly api = inject(ProposalsApi);
  private readonly session = inject(SessionService);
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');
  private readonly editor = viewChild(TextAreaComponent);
  private readonly destroyRef = inject(DestroyRef);
  private request?: AbortController;
  private afterClose: string | null = null;
  protected readonly pending = resource({ loader: ({ abortSignal }) => this.api.pending(abortSignal) });
  protected readonly rejectTarget = signal<PendingProposal | null>(null);
  protected readonly reason = signal('');
  protected readonly busy = signal(false);
  protected readonly announcement = signal('');
  protected readonly error = signal('');
  protected readonly reasonError = signal('');
  protected readonly genres = genreLabels;

  constructor() {
    this.destroyRef.onDestroy(() => this.request?.abort());
    effect(() => {
      const error = this.pending.error();
      if (error instanceof ProposalError && error.problem === 'notAllowed') void this.session.refresh();
    });
  }

  protected reload(): void {
    this.heading().nativeElement.focus({ preventScroll: true });
    this.pending.reload();
  }

  protected askToReject(game: PendingProposal): void {
    if (this.busy()) return;
    this.error.set('');
    this.reasonError.set('');
    this.reason.set('');
    this.rejectTarget.set(game);
  }

  protected reject(event: Event): void {
    event.preventDefault();
    const game = this.rejectTarget();
    if (!game || this.busy()) return;
    const reason = this.reason().trim();
    if (!reason || [...reason].length > 200) {
      this.reasonError.set('Enter a reason of 1 to 200 characters.');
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
    if (this.afterClose !== null) {
      this.heading().nativeElement.focus({ preventScroll: true });
      this.announcement.set(this.afterClose);
      this.afterClose = null;
    }
  }

  protected async decide(game: PendingProposal, reason: string | null): Promise<void> {
    if (this.busy() || this.session.state().status !== 'admin') return;
    const request = new AbortController();
    this.request = request;
    this.busy.set(true);
    this.error.set('');
    this.reasonError.set('');
    this.announcement.set('');
    try {
      const status = await this.api.review(game.id, reason, request.signal);
      if (request.signal.aborted) return;
      if (status === 'approved') this.games.refresh();
      this.removeFromQueue(game, `${game.name}: ${PROPOSAL_STATUS_LABEL[status]}.`);
    } catch (error) {
      if (request.signal.aborted) return;
      if (error instanceof ProposalError) {
        if (error.problem === 'stale') {
          this.removeFromQueue(game, `${game.name} has already been reviewed.`);
          this.pending.reload();
          return;
        }
        if (error.problem === 'notAllowed') void this.session.refresh();
        if (error.problem === 'invalidReason' && this.rejectTarget()) {
          this.reasonError.set('Enter a reason of 1 to 200 characters.');
          this.editor()?.focus();
          return;
        }
      }
      this.error.set('The decision could not be confirmed. Try again.');
    } finally {
      if (!request.signal.aborted) this.busy.set(false);
    }
  }

  protected platforms(game: PendingProposal): string {
    return platformInfos(game).map(({ label }) => label).join(', ');
  }

  private removeFromQueue(game: PendingProposal, announcement: string): void {
    this.pending.update((list) => list?.filter(({ id }) => id !== game.id));
    if (this.rejectTarget()) {
      this.afterClose = announcement;
      this.closeRejection();
    } else {
      this.heading().nativeElement.focus({ preventScroll: true });
      this.announcement.set(announcement);
    }
  }
}
