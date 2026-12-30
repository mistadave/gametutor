import { signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SessionService, SessionState } from '@core/session.service';
import { GameStore } from '../../../catalogue';
import { type PendingProposal, ProposalsApi } from '../../../proposals';
import { type OpenReport, ReportsApi, ReportsError } from '../../data/reports.api';
import { AdminQueuePageComponent } from './admin-queue-page.component';

describe('Admin queue', () => {
  const report = (n: number): OpenReport => ({
    id: `report-${n}`, linkId: 'link-1', linkTitle: `Title ${n}`, gameName: 'Fixture game', reason: 'broken', note: null,
  });
  const game: PendingProposal = {
    id: '1', qid: 'Q123', name: 'Fixture game', mainGenre: 'other', extraGenres: [], platforms: ['pc'],
  };
  const reports = (total: number, ...rows: OpenReport[]) => ({ reports: rows, total });
  const proposals = (total: number, ...rows: PendingProposal[]) => ({ proposals: rows, total });
  const UNKNOWN = 'The total is unavailable until both lists load.';

  let state: WritableSignal<Partial<SessionState>>;
  let openReports: jasmine.Spy;
  let resolve: jasmine.Spy;
  let pending: jasmine.Spy;
  let review: jasmine.Spy;
  let fixture: ComponentFixture<AdminQueuePageComponent>;
  let page: HTMLElement;

  beforeEach(async () => {
    state = signal<Partial<SessionState>>({ status: 'admin' });
    openReports = jasmine.createSpy('openReports').and.resolveTo(reports(0));
    resolve = jasmine.createSpy('resolve');
    pending = jasmine.createSpy('pending').and.resolveTo(proposals(0));
    review = jasmine.createSpy('review');
    await TestBed.configureTestingModule({
      providers: [
        { provide: GameStore, useValue: { refresh: () => undefined } },
        { provide: ReportsApi, useValue: { openReports, resolve } },
        { provide: ProposalsApi, useValue: { pending, review } },
        { provide: SessionService, useValue: { state, refresh: () => Promise.resolve() } },
      ],
    }).compileComponents();
  });

  afterEach(() => page.remove());

  async function open(): Promise<void> {
    fixture = TestBed.createComponent(AdminQueuePageComponent);
    page = fixture.nativeElement;
    // The dialog and the focus need a page on screen.
    document.body.appendChild(page);
    await render();
  }

  /** Waits for the requests and for the close event of a dialog, which the browser sends with a frame. */
  async function render(): Promise<void> {
    for (let i = 0; i < 4; i++) {
      fixture.detectChanges();
      await new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
      await fixture.whenStable();
    }
  }

  const total = () => page.querySelector('.total')!.textContent!.trim();
  /** The status of the page itself, not the ones of its sections. */
  const announcement = () => page.querySelector(':scope > [role="status"]')!.textContent!.trim();

  /** The first button with this text, within the selector. */
  async function press(text: string, within = ':scope'): Promise<void> {
    [...page.querySelectorAll<HTMLButtonElement>(`${within} button`)]
      .find((button) => button.textContent!.trim() === text)!.click();
    await render();
  }

  it('adds the totals of both sections, not the rows they show, once both are known', async () => {
    let answer!: (value: unknown) => void;
    openReports.and.resolveTo(reports(1001, report(1)));
    pending.and.returnValue(new Promise((done) => { answer = done; }));
    await open();

    expect([...page.querySelectorAll('h1, section h2')].map((h) => h.textContent)).toEqual([
      'Admin queue', 'Open reports', 'Pending game proposals',
    ]);
    expect(page.textContent).toContain('Loading game proposals…');
    expect(total()).toBe(UNKNOWN);

    answer(proposals(1001, game));
    await render();
    expect(total()).toBe('2002 items to review');
    expect(announcement()).toBe('');
  });

  it('keeps one section usable while the other has failed, and counts after its retry', async () => {
    openReports.and.rejectWith(new ReportsError('unavailable'));
    pending.and.resolveTo(proposals(1, game));
    review.and.resolveTo('approved');
    await open();
    expect(page.textContent).toContain("Reports couldn't be loaded.");
    expect(total()).toBe(UNKNOWN);

    pending.and.resolveTo(proposals(0));
    await press('Approve');
    expect(announcement()).toBe('Fixture game: Approved.');
    expect(page.textContent).toContain('There are no pending proposals.');

    openReports.and.resolveTo(reports(1, report(1)));
    await press('Reload reports');
    expect(total()).toBe('1 item to review');
  });

  it('announces one decision that settles several reports, with the new total', async () => {
    openReports.and.resolveTo(reports(3, report(1), report(2), report(3)));
    pending.and.resolveTo(proposals(1, game));
    resolve.and.resolveTo('removed');
    await open();
    expect(total()).toBe('4 items to review');

    openReports.and.resolveTo(reports(0));
    await press('Remove link', 'li');
    const input = page.querySelector<HTMLInputElement>('dialog[open] input')!;
    input.value = 'Off topic';
    input.dispatchEvent(new Event('input'));
    await press('Remove link', 'dialog[open]');

    expect(total()).toBe('1 item to review');
    expect(announcement()).toBe('Link removed. 1 item to review.');
    expect(page.textContent).toContain('There are no open reports.');
  });

  it('keeps nothing for somebody who is no longer the admin', async () => {
    openReports.and.resolveTo(reports(1, report(1)));
    pending.and.resolveTo(proposals(1, game));
    await open();
    expect(total()).toBe('2 items to review');

    state.set({ status: 'member' });
    await render();
    expect(page.textContent!.trim()).toBe('');
  });
});
