import {
  ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, inject, resource, signal, viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { SessionService } from '@core/session.service';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { IconComponent } from '@shared/ui/icon/icon.component';
import { InputFieldComponent } from '@shared/ui/input-field/input-field.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { genreLabels, platformInfos } from '../../../catalogue';
import { ProposalError, ProposalsApi } from '../../data/proposals.api';
import { type GameMatch, PROPOSAL_STATUS_LABEL, type ProposalStatus } from '../../model/proposal';

type SearchState = 'initial' | 'waiting' | 'results' | 'unavailable';

@Component({
  selector: 'app-my-proposals-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, IconComponent, InputFieldComponent, RouterLink, StatusMessageComponent],
  templateUrl: './my-proposals-page.component.html',
  styleUrl: './my-proposals-page.component.scss',
})
export class MyProposalsPageComponent {
  private readonly session = inject(SessionService);
  private readonly api = inject(ProposalsApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly field = viewChild(InputFieldComponent);
  private readonly historyHeading = viewChild.required<ElementRef<HTMLElement>>('historyHeading');
  private readonly historyVersion = signal(0);
  private searchRequest?: AbortController;
  private submission?: AbortController;
  protected readonly account = this.session.state;
  protected readonly canPropose = computed(() => ['member', 'admin'].includes(this.account().status));
  protected readonly history = resource({
    params: () => this.canPropose() || this.account().status === 'suspended' ? this.historyVersion() : undefined,
    loader: ({ abortSignal }) => this.api.history(abortSignal),
  });
  protected readonly statusLabel = PROPOSAL_STATUS_LABEL;
  protected readonly query = signal('');
  protected readonly searchState = signal<SearchState>('initial');
  protected readonly matches = signal<GameMatch[]>([]);
  protected readonly submitting = signal<string | null>(null);
  protected readonly announcement = signal('');
  protected readonly submissionError = signal('');
  protected readonly genres = genreLabels;
  protected readonly duplicate: Record<ProposalStatus, string> = {
    proposed: 'Already proposed',
    approved: 'Already in the catalogue',
    rejected: 'Previously rejected',
  };

  constructor() {
    effect(() => {
      const error = this.history.error();
      if (error instanceof ProposalError && error.problem === 'notAllowed') void this.session.refresh();
    });
    this.destroyRef.onDestroy(() => {
      this.searchRequest?.abort();
      this.submission?.abort();
    });
  }

  protected reloadHistory(): void {
    if (this.account().status === 'detailsUnavailable') void this.session.refresh();
    this.historyHeading().nativeElement.focus({ preventScroll: true });
    this.history.reload();
  }

  protected async search(event: Event): Promise<void> {
    event.preventDefault();
    const query = this.query().trim();
    if (!query || !this.canPropose() || this.submitting()) return;
    this.searchRequest?.abort();
    const request = new AbortController();
    this.searchRequest = request;
    this.announcement.set('');
    this.submissionError.set('');
    this.searchState.set('waiting');
    this.matches.set([]);
    try {
      const matches = await this.api.search(query, request.signal);
      if (request.signal.aborted || !this.canPropose()) return;
      this.matches.set(matches);
      this.searchState.set('results');
      if (matches.length) this.announcement.set(`${matches.length} game${matches.length === 1 ? '' : 's'} found.`);
    } catch (error) {
      if (request.signal.aborted) return;
      this.searchState.set('unavailable');
      if (error instanceof ProposalError && error.problem === 'notAllowed') void this.session.refresh();
    }
  }

  protected async propose(game: GameMatch, event: Event): Promise<void> {
    if (!this.canPropose() || this.submitting() || game.status) return;
    const button = event.currentTarget as HTMLButtonElement;
    const request = new AbortController();
    this.submission = request;
    this.submitting.set(game.qid);
    this.submissionError.set('');
    this.announcement.set('');
    try {
      const result = await this.api.submit(game.qid, request.signal);
      if (request.signal.aborted || !this.canPropose()) return;
      if (result.submitted) this.historyVersion.update((version) => version + 1);
      if (button.ownerDocument.activeElement === button) this.field()?.focus({ preventScroll: true });
      this.matches.update((matches) => matches.map((match) =>
        match.qid === game.qid || match.qid === result.qid ? { ...match, status: result.status } : match));
      this.announcement.set(result.submitted
        ? `${game.name} was proposed for review.`
        : `${game.name} — ${this.duplicate[result.status].toLowerCase()}.`);
    } catch (error) {
      if (request.signal.aborted) return;
      if (error instanceof ProposalError && error.problem === 'notAllowed') void this.session.refresh();
      this.submissionError.set(error instanceof ProposalError && error.problem === 'unsupported'
        ? 'This Wikidata entry is no longer available to propose.'
        : 'The proposal could not be confirmed. Try again.');
    } finally {
      if (!request.signal.aborted) this.submitting.set(null);
    }
  }

  protected platforms(game: GameMatch): string {
    return platformInfos(game).map(({ label }) => label).join(', ');
  }
}
