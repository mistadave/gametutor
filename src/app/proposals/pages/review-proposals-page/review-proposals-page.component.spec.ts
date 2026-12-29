import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SessionService } from '@core/session.service';
import { GameStore } from '../../../catalogue';
import { type PendingProposal, ProposalError, ProposalsApi } from '../../data/proposals.api';
import { ReviewProposalsPageComponent } from './review-proposals-page.component';

describe('Game proposals review', () => {
  const game: PendingProposal = {
    id: '1', qid: 'Q123', name: 'Fixture game', mainGenre: 'other', extraGenres: [], platforms: ['pc'],
  };
  let fixture: ComponentFixture<ReviewProposalsPageComponent>;
  let page: HTMLElement;
  let pending: jasmine.Spy;
  let refreshGames: jasmine.Spy;
  let review: jasmine.Spy;

  beforeEach(async () => {
    pending = jasmine.createSpy('pending').and.resolveTo([game]);
    refreshGames = jasmine.createSpy('refreshGames');
    review = jasmine.createSpy('review');
    await TestBed.configureTestingModule({
      providers: [
        { provide: GameStore, useValue: { refresh: refreshGames } },
        { provide: ProposalsApi, useValue: { pending, review } },
        { provide: SessionService, useValue: { state: signal({ status: 'admin' }) } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ReviewProposalsPageComponent);
    page = fixture.nativeElement;
    await render();
  });

  async function render(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('approves once and removes the confirmed row', async () => {
    review.and.resolveTo('approved');
    const approve = page.querySelector<HTMLButtonElement>('[aria-label="Approve Fixture game"]')!;
    approve.click();
    approve.click();
    await render();
    expect(refreshGames).toHaveBeenCalledTimes(1);
    expect(review).toHaveBeenCalledOnceWith('1', null, jasmine.any(AbortSignal));
    expect(page.textContent).toContain('Fixture game: Approved.');
    expect(page.textContent).toContain('There are no pending proposals.');
    expect(document.activeElement).toBe(page.querySelector('h1'));
  });

  it('requires a reason and preserves the open dialog and value after a failure', async () => {
    review.and.rejectWith(new ProposalError('unavailable'));
    page.querySelector<HTMLButtonElement>('[aria-label="Reject Fixture game"]')!.click();
    await render();

    const dialog = page.querySelector<HTMLDialogElement>('dialog')!;
    const input = dialog.querySelector('textarea')!;
    const confirm = dialog.querySelector<HTMLButtonElement>('[type="submit"]')!;
    confirm.click();
    await render();
    expect(review).not.toHaveBeenCalled();
    expect(input.getAttribute('aria-invalid')).toBe('true');

    input.value = ' Outside the scope ';
    input.dispatchEvent(new Event('input'));
    confirm.click();
    await render();
    expect(review).toHaveBeenCalledOnceWith('1', 'Outside the scope', jasmine.any(AbortSignal));
    expect(dialog.open).toBeTrue();
    expect(input.value).toBe(' Outside the scope ');
    expect(dialog.textContent).toContain('The decision could not be confirmed.');
  });

  it('refreshes a stale queue after another admin makes a decision', async () => {
    review.and.rejectWith(new ProposalError('stale'));
    pending.and.resolveTo([]);
    page.querySelector<HTMLButtonElement>('[aria-label="Approve Fixture game"]')!.click();
    await render();
    expect(pending.calls.count()).toBe(2);
    expect(page.textContent).toContain('Fixture game has already been reviewed.');
  });
});
