import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { AppHeaderComponent } from './app-header.component';
import { SessionService } from './core/session.service';
import type { SessionState } from './core/session.service';
import { FakeSessionService } from './core/session.testing';

describe('AppHeaderComponent', () => {
  let session: FakeSessionService;

  beforeEach(() => {
    session = new FakeSessionService();
    TestBed.configureTestingModule({ providers: [
      provideRouter([{ path: 'account', children: [] }, { path: 'my-links', children: [] }]),
      { provide: SessionService, useValue: session },
    ] });
  });

  function start(state: SessionState) {
    session.set(state);
    const fixture = TestBed.createComponent(AppHeaderComponent);
    fixture.detectChanges();
    return fixture;
  }

  const cases: { state: SessionState; actions: [string, string | null][] }[] = [
    { state: { status: 'unknown' }, actions: [] },
    { state: { status: 'signedOut' }, actions: [['Sign in', '/sign-in']] },
    { state: { status: 'joining' }, actions: [['Finish joining', '/join'], ['Sign out', null]] },
    { state: { status: 'member', pseudonym: 'Alex' }, actions: [['My links', '/my-links'], ['My proposals', '/my-proposals'], ['Alex', '/account'], ['Sign out', null]] },
    { state: { status: 'suspended', pseudonym: 'Alex' }, actions: [['My links', '/my-links'], ['My proposals', '/my-proposals'], ['Alex', '/account'], ['Sign out', null]] },
    { state: { status: 'admin', pseudonym: 'Alex' }, actions: [['Members', '/admin/members'], ['Game proposals', '/admin/game-proposals'], ['My links', '/my-links'], ['My proposals', '/my-proposals'], ['Alex', '/account'], ['Sign out', null]] },
    { state: { status: 'detailsUnavailable' }, actions: [['Account', '/account'], ['Sign out', null]] },
  ];

  for (const { state, actions } of cases) {
    it(`shows the account actions for ${state.status} in order`, () => {
      const element: HTMLElement = start(state).nativeElement;
      const nav = element.querySelector('nav[aria-label="Account"]');
      expect(nav).not.toBeNull();
      expect([...(nav?.querySelectorAll('a, button') ?? [])].map((item) =>
        [item.textContent?.trim(), item.getAttribute('href')],
      )).toEqual(actions);
      expect(nav?.getAttribute('aria-busy')).toBe(state.status === 'unknown' ? 'true' : null);
    });
  }

  it('reserves the account action height while checking', () => {
    const fixture = start({ status: 'unknown' });
    const element: HTMLElement = fixture.nativeElement;
    const nav = () => element.querySelector('nav[aria-label="Account"]');
    const height = nav()?.getBoundingClientRect().height ?? 0;
    expect(height).toBeGreaterThanOrEqual(44);
    session.set({ status: 'member', pseudonym: 'Alex' });
    fixture.detectChanges();
    expect(nav()?.getBoundingClientRect().height).toBe(height);
  });

  it('names the pseudonym link and marks the current account page', async () => {
    const fixture = start({ status: 'member', pseudonym: 'Alex' });
    const element: HTMLElement = fixture.nativeElement;
    await TestBed.inject(Router).navigateByUrl('/account?view=details');
    fixture.detectChanges();
    await fixture.whenStable();
    const account = element.querySelector('a[href="/account"]');
    expect(account?.getAttribute('aria-label')).toBe('Your account: Alex');
    expect(account?.getAttribute('aria-current')).toBe('page');
  });

  it('marks "My links" on its page', async () => {
    const fixture = start({ status: 'member', pseudonym: 'Alex' });
    const element: HTMLElement = fixture.nativeElement;
    await TestBed.inject(Router).navigateByUrl('/my-links');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(element.querySelector('a[href="/my-links"]')?.getAttribute('aria-current')).toBe('page');
    expect(element.querySelector('a[href="/account"]')?.getAttribute('aria-current')).toBeNull();
  });
});
