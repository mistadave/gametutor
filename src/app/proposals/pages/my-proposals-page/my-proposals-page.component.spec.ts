import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SessionService } from '@core/session.service';
import { ProposalError, ProposalsApi } from '../../data/proposals.api';
import type { GameMatch, ProposalStatus } from '../../model/proposal';
import { MyProposalsPageComponent } from './my-proposals-page.component';

describe('My proposals', () => {
  const match: GameMatch = {
    qid: 'Q123', name: 'Fixture game', mainGenre: 'puzzle', extraGenres: [], platforms: ['pc'], status: null,
  };
  let fixture: ComponentFixture<MyProposalsPageComponent>;
  let page: HTMLElement;
  let search: jasmine.Spy;
  let history: jasmine.Spy;
  let submit: jasmine.Spy;
  let account: ReturnType<typeof signal<{ status: string }>>;

  beforeEach(async () => {
    account = signal({ status: 'member' });
    search = jasmine.createSpy('search').and.resolveTo([match]);
    history = jasmine.createSpy('history').and.resolveTo([]);
    submit = jasmine.createSpy('submit').and.resolveTo({ qid: 'Q123', status: 'proposed', submitted: true });
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: SessionService, useValue: { state: account, refresh: async () => undefined } },
        { provide: ProposalsApi, useValue: { search, submit, history } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(MyProposalsPageComponent);
    page = fixture.nativeElement;
    fixture.detectChanges();
  });

  function searchFor(value: string): void {
    const input = page.querySelector('input')!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    page.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();
  }

  async function render(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('shows mapped metadata and submits the selected QID once', async () => {
    searchFor('Fixture');
    await render();
    const list = page.querySelector('[aria-label="Search results"]')!;
    expect(list.textContent).toContain('Puzzle');
    expect(list.textContent).toContain('PC');
    expect(list.querySelector('a')?.href).toBe('https://www.wikidata.org/wiki/Q123');
    const propose = list.querySelector('button')!;
    propose.click();
    propose.click();
    await render();
    expect(history.calls.count()).toBe(2);
    expect(submit).toHaveBeenCalledOnceWith('Q123', jasmine.any(AbortSignal));
    expect(page.textContent).toContain('Already proposed');
    expect(page.querySelector('[role="status"]')?.textContent).toContain('was proposed for review');
  });

  it('explains each reserved state without a proposal action', async () => {
    search.and.resolveTo((['proposed', 'approved', 'rejected'] as ProposalStatus[]).map(
      (status, index) => ({ ...match, qid: `Q12${index}`, status }),
    ));
    searchFor('Fixture');
    await render();
    const list = page.querySelector('[aria-label="Search results"]')!;
    expect(list.textContent).toContain('Already proposed');
    expect(list.textContent).toContain('Already in the catalogue');
    expect(list.textContent).toContain('Previously rejected');
    expect(list.querySelector('button')).toBeNull();
  });

  it('ignores an older search even if its request returns after the new one', async () => {
    let resolveOlder!: (games: GameMatch[]) => void;
    search.and.returnValues(new Promise<GameMatch[]>((resolve) => { resolveOlder = resolve; }), Promise.resolve([]));
    searchFor('Older');
    searchFor('Newer');
    resolveOlder([match]);
    await render();
    expect(search.calls.first().args[1].aborted).toBeTrue();
    expect(page.textContent).toContain('No matching games found.');
    expect(page.textContent).not.toContain('Fixture game');
  });

  it('keeps the search query on failure and hides search when suspended', async () => {
    search.and.rejectWith(new ProposalError('unavailable'));
    searchFor('Fixture');
    await render();
    expect(page.querySelector('input')?.value).toBe('Fixture');
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('temporarily unavailable');
    account.set({ status: 'suspended' });
    fixture.detectChanges();
    expect(page.querySelector('form')).toBeNull();
  });
  it('shows private history and the approved link for a suspended member', async () => {
    history.and.resolveTo([
      { id: '1', name: 'Approved fixture', slug: 'approved-fixture', status: 'approved', rejectionReason: null },
      { id: '2', name: 'Rejected fixture', slug: 'rejected-fixture', status: 'rejected', rejectionReason: 'Outside the catalogue scope' },
    ]);
    account.set({ status: 'detailsUnavailable' });
    await render();
    account.set({ status: 'suspended' });
    await render();
    const list = page.querySelector('[aria-label="Proposal history"]')!;
    expect(page.querySelector('form')).toBeNull();
    expect(list.querySelector('a')?.getAttribute('href')).toBe('/games/approved-fixture');
    expect(list.textContent).toContain('Outside the catalogue scope');
  });

});
