import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { SessionService } from '@core/session.service';
import type { SessionState } from '@core/session.service';
import { FakeSessionService } from '@core/session.testing';
import { AccountPageComponent } from './account-page.component';

const MEMBER: SessionState = { status: 'member', email: 'alex@example.com', pseudonym: 'Alex' };

describe('AccountPageComponent', () => {
  let session: FakeSessionService;

  beforeEach(() => {
    session = new FakeSessionService();
    session.set(MEMBER);
    TestBed.configureTestingModule({ providers: [
      provideRouter([]),
      { provide: SessionService, useValue: session },
    ] });
  });

  function start() {
    const fixture = TestBed.createComponent(AccountPageComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    return { fixture, element };
  }

  it('refreshes once and waits before showing the account details', async () => {
    let finish: (value: SessionState) => void = () => undefined;
    const waiting = new Promise<SessionState>((resolve) => { finish = resolve; });
    const refresh = spyOn(session, 'refresh').and.returnValue(waiting);
    const { fixture, element } = start();
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(element.textContent).toContain('Loading your account…');
    expect(element.textContent).not.toContain('alex@example.com');

    finish(MEMBER);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(element.querySelector<HTMLInputElement>('input[autocomplete="nickname"]')?.value).toBe('Alex');
    expect(element.textContent).toContain('alex@example.com');
    expect(element.textContent).toContain('Only you and the admin can see it.');
    expect(element.querySelector('input[type="email"]')).toBeNull();
    expect(element.querySelector('a[href="/guidelines"]')?.textContent?.trim()).toBe('User guidelines');
  });

  it('explains account load failure and moves focus to the heading while reloading', async () => {
    session.set({ status: 'detailsUnavailable' });
    const { fixture, element } = start();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(element.querySelector('[role="alert"]')?.textContent).toContain("Your account can't be loaded");
    const reload = element.querySelector('button');
    expect(reload?.textContent?.trim()).toBe('Reload account');

    session.set(MEMBER);
    reload?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(session.refreshCalls).toBe(2);
    expect(document.activeElement).toBe(element.querySelector('h1'));
    expect(element.textContent).toContain('alex@example.com');
  });
});
