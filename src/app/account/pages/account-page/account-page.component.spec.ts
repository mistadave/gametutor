import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { SessionService } from '@core/session.service';
import type { SessionState } from '@core/session.service';
import { FakeSessionService } from '@core/session.testing';
import { AccountApi } from '../../data/account.api';
import { FakeAccountApi } from '../../data/account.testing';
import { AccountPageComponent } from './account-page.component';

const MEMBER: SessionState = { status: 'member', email: 'alex@example.com', pseudonym: 'Alex' };

describe('AccountPageComponent', () => {
  let session: FakeSessionService;
  let account: FakeAccountApi;

  beforeEach(() => {
    session = new FakeSessionService();
    session.set(MEMBER);
    account = new FakeAccountApi();
    TestBed.configureTestingModule({ providers: [
      provideRouter([]),
      { provide: SessionService, useValue: session },
      { provide: AccountApi, useValue: account },
    ] });
  });

  function start() {
    const fixture = TestBed.createComponent(AccountPageComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    return {
      fixture, element,
      get pseudonym() { return element.querySelector<HTMLInputElement>('input[autocomplete="nickname"]')!; },
      get submit() { return element.querySelector<HTMLButtonElement>('form button[type="submit"]'); },
      async settle() {
        await new Promise((done) => setTimeout(done));
        fixture.detectChanges();
      },
      type(value: string) {
        this.pseudonym.value = value;
        this.pseudonym.dispatchEvent(new Event('input'));
        fixture.detectChanges();
      },
    };
  }

  async function edit() {
    const page = start();
    await page.settle();
    return page;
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

  it('focuses an empty pseudonym field and sends nothing', async () => {
    const page = await edit();
    page.type('');
    page.submit?.click();
    await page.settle();
    expect(page.element.textContent).toContain('Enter a pseudonym.');
    expect(document.activeElement).toBe(page.pseudonym);
    expect(account.calls).toEqual([]);
  });

  it('announces success, refreshes the session name and keeps focus on the button', async () => {
    const page = await edit();
    const status = page.element.querySelector('[role="status"]');
    expect(status?.textContent?.trim()).toBe('');
    const refresh = spyOn(session, 'refresh').and.callFake(async () => {
      session.set({ ...MEMBER, pseudonym: 'AlexTwo' });
      return session.state();
    });
    page.type('AlexTwo');
    page.submit?.focus();
    page.submit?.click();
    await page.settle();
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(page.element.querySelector('[role="status"]')).toBe(status);
    expect(status?.textContent?.trim()).toBe('Pseudonym saved.');
    expect(page.pseudonym.value).toBe('AlexTwo');
    expect(document.activeElement).toBe(page.submit);
  });

  it('keeps a taken name visible and reports the error at the field', async () => {
    account.fail('changePseudonym', 'nameTaken');
    const page = await edit();
    page.type('TakenName');
    page.submit?.click();
    await page.settle();
    expect(page.pseudonym.value).toBe('TakenName');
    expect(page.pseudonym.getAttribute('aria-invalid')).toBe('true');
    expect(page.element.querySelector('app-input-field .error')?.textContent).toContain('That pseudonym is taken or too close to another one.');
    expect(document.activeElement).toBe(page.pseudonym);
  });

  it('makes the pseudonym read-only for a suspended member', async () => {
    session.set({ ...MEMBER, status: 'suspended', suspensionReason: 'Reason' });
    const page = await edit();
    expect(page.pseudonym.value).toBe('Alex');
    expect(page.pseudonym.readOnly).toBeTrue();
    expect(page.submit).toBeNull();
    expect(page.element.textContent).toContain("You can't change your pseudonym while your account is suspended.");
  });

  it('refreshes the account after a refusal and shows the new suspension', async () => {
    account.fail('changePseudonym', 'notAllowed');
    const page = await edit();
    const refresh = spyOn(session, 'refresh').and.callFake(async () => {
      session.set({ ...MEMBER, status: 'suspended', suspensionReason: 'Reason' });
      return session.state();
    });
    page.type('NewName');
    page.submit?.click();
    await page.settle();
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(page.pseudonym.readOnly).toBeTrue();
    expect(page.submit).toBeNull();
    expect(page.element.textContent).toContain("You can't change your pseudonym while your account is suspended.");
  });
});
