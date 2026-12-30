import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { createClient } from '@supabase/supabase-js';

import { SessionService } from '@core/session.service';
import { SupabaseService } from '@core/supabase.service';
import { GameStore } from '../../../catalogue';
import { type PendingProposal, ProposalError, ProposalsApi } from '../../data/proposals.api';
import { ReviewProposalsPageComponent } from './review-proposals-page.component';

/** Waits for the requests and for the close event of the dialog, which the browser sends with a frame. */
async function render(fixture: ComponentFixture<unknown>): Promise<void> {
  for (let i = 0; i < 4; i++) {
    fixture.detectChanges();
    await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
    await fixture.whenStable();
  }
}

describe('Game proposals review', () => {
  const game: PendingProposal = {
    id: '1', qid: 'Q123', name: 'Fixture game', mainGenre: 'other', extraGenres: [], platforms: ['pc'],
  };
  let fixture: ComponentFixture<ReviewProposalsPageComponent>;
  let page: HTMLElement;
  let pending: jasmine.Spy;
  let refreshGames: jasmine.Spy;
  let review: jasmine.Spy;
  let totals: (number | null)[];
  let decided: string[];

  const queue = (...proposals: PendingProposal[]) => ({ proposals, total: proposals.length });

  beforeEach(async () => {
    totals = [];
    decided = [];
    pending = jasmine.createSpy('pending').and.resolveTo(queue(game));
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
    fixture.componentInstance.totalChange.subscribe((total) => totals.push(total));
    fixture.componentInstance.decided.subscribe((text) => decided.push(text));
    page = fixture.nativeElement;
    // The dialog and the focus need a page on screen.
    document.body.appendChild(page);
    await render(fixture);
  });

  afterEach(() => page.remove());

  it('approves once and removes the confirmed row', async () => {
    review.and.resolveTo('approved');
    pending.and.resolveTo(queue());
    const approve = page.querySelector<HTMLButtonElement>('[aria-label="Approve Fixture game"]')!;
    approve.click();
    approve.click();
    await render(fixture);
    expect(refreshGames).toHaveBeenCalledTimes(1);
    expect(review).toHaveBeenCalledOnceWith('1', null, jasmine.any(AbortSignal));
    expect(decided).toEqual(['Fixture game: Approved.']);
    expect(totals.at(-1)).toBe(0);
    expect(page.textContent).toContain('There are no pending proposals.');
    expect(document.activeElement).toBe(page.querySelector('h2'));
  });

  it('requires a reason and preserves the open dialog and value after a failure', async () => {
    review.and.rejectWith(new ProposalError('unavailable'));
    page.querySelector<HTMLButtonElement>('[aria-label="Reject Fixture game"]')!.click();
    await render(fixture);

    const dialog = page.querySelector<HTMLDialogElement>('dialog')!;
    const input = dialog.querySelector('textarea')!;
    const confirm = dialog.querySelector<HTMLButtonElement>('[type="submit"]')!;
    confirm.click();
    await render(fixture);
    expect(review).not.toHaveBeenCalled();
    expect(input.getAttribute('aria-invalid')).toBe('true');

    input.value = ' Outside the scope ';
    input.dispatchEvent(new Event('input'));
    confirm.click();
    await render(fixture);
    expect(review).toHaveBeenCalledOnceWith('1', 'Outside the scope', jasmine.any(AbortSignal));
    expect(dialog.open).toBeTrue();
    expect(input.value).toBe(' Outside the scope ');
    expect(dialog.textContent).toContain("This change couldn't be saved. Try again.");

    review.and.resolveTo('rejected');
    pending.and.resolveTo(queue({ ...game, id: '2', name: 'Next game' }));
    confirm.click();
    await render(fixture);
    expect(dialog.open).toBeFalse();
    expect(decided).toEqual(['Fixture game: Rejected.']);
    expect(document.activeElement).toBe(page.querySelector('[aria-label="Wikidata entry for Next game"]'));
  });

  it('refreshes a stale queue after another admin makes a decision', async () => {
    review.and.rejectWith(new ProposalError('stale'));
    pending.and.resolveTo(queue());
    page.querySelector<HTMLButtonElement>('[aria-label="Approve Fixture game"]')!.click();
    await render(fixture);
    expect(pending.calls.count()).toBe(2);
    expect(page.textContent).toContain('This item has already been handled. The queue has been updated.');
    expect(decided).toEqual([]);
  });

  it('reports no total when the read fails, and reads again on request', async () => {
    pending.and.rejectWith(new ProposalError('unavailable'));
    review.and.resolveTo('approved');
    totals.length = 0;
    page.querySelector<HTMLButtonElement>('[aria-label="Approve Fixture game"]')!.click();
    await render(fixture);
    expect(page.textContent).toContain('Game proposals could not be loaded.');
    expect(totals).toEqual([null]);
    expect(decided).toEqual(['Fixture game: Approved.']);

    pending.and.resolveTo(queue(game));
    [...page.querySelectorAll('button')].find((button) => button.textContent!.trim() === 'Reload proposals')!.click();
    await render(fixture);
    expect(totals.at(-1)).toBe(1);
    expect(page.querySelectorAll('li').length).toBe(1);
  });
});

let clients = 0;

describe('Pages of the pending game proposals', () => {
  const rows = Array.from({ length: 1001 }, (_, i) => ({
    game_id: `game-${i + 1}`, qid: `Q${i + 1}`, name: `Game ${i + 1}`,
    main_genre: 'other', extra_genres: [], platforms: ['pc'],
  }));
  let page: HTMLElement;

  afterEach(() => page.remove());

  it('reaches proposal 1,001 page by page, with the total of all from the start', async () => {
    /** The range of every read, in order. */
    const ranges: [offset: number, limit: number][] = [];
    /** A real supabase-js client whose requests end here. It answers as PostgREST with `max_rows` 1000. */
    async function postgrest(input: RequestInfo | URL): Promise<Response> {
      const url = new URL(String(input instanceof Request ? input.url : input));
      const offset = Number(url.searchParams.get('offset'));
      const limit = Number(url.searchParams.get('limit'));
      ranges.push([offset, limit]);
      const part = rows.slice(offset, offset + Math.min(limit, 1000));
      return new Response(JSON.stringify(part), { status: 200, headers: {
        'Content-Type': 'application/json', 'Content-Range': `${offset}-${offset + part.length - 1}/${rows.length}`,
      } });
    }
    const client = createClient('https://backend.test', 'test-key', {
      auth: { persistSession: false, autoRefreshToken: false, storageKey: `proposals-spec-${++clients}` },
      global: { fetch: postgrest },
    });
    await TestBed.configureTestingModule({
      providers: [
        { provide: GameStore, useValue: {} },
        { provide: SupabaseService, useValue: { getClient: () => Promise.resolve(client) } },
        { provide: SessionService, useValue: { state: signal({ status: 'admin' }) } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(ReviewProposalsPageComponent);
    const totals: (number | null)[] = [];
    fixture.componentInstance.totalChange.subscribe((total) => totals.push(total));
    page = fixture.nativeElement;
    document.body.appendChild(page);
    await render(fixture);
    const items = () => page.querySelectorAll('li');
    expect(items().length).toBe(100);
    expect(totals.at(-1)).toBe(1001);

    for (let pages = 1; page.querySelector('[data-more]') && pages <= 20; pages++) {
      page.querySelector<HTMLButtonElement>('[data-more]')!.click();
      await render(fixture);
    }
    expect(items().length).toBe(1001);
    expect(items()[1000].textContent).toContain('Game 1001');
    expect(totals.at(-1)).toBe(1001);
    expect(ranges).toEqual(Array.from({ length: 11 }, (_, i) => [i * 100, 100]));
    expect(page.querySelector('[data-more]')).toBeNull();
    expect(document.activeElement).toBe(items()[1000].querySelector('a'));
  });
});
