import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { SessionService } from '@core/session.service';
import { FakeSessionService } from '@core/session.testing';
import { ShellMessages } from '@core/shell-messages.service';
import { AccountApi } from '../../data/account.api';
import { FakeAccountApi } from '../../data/account.testing';
import { SignInPageComponent } from './sign-in-page.component';

@Component({ template: '' })
class PageStub {}

describe('SignInPageComponent', () => {
  let account: FakeAccountApi;
  let session: FakeSessionService;
  let harness: RouterTestingHarness;
  let element: HTMLElement;

  beforeEach(async () => {
    account = new FakeAccountApi();
    session = new FakeSessionService();
    TestBed.configureTestingModule({ providers: [
      { provide: AccountApi, useValue: account },
      { provide: SessionService, useValue: session },
      provideRouter([
        { path: 'sign-in', component: SignInPageComponent },
        { path: 'games', component: PageStub },
        { path: 'join', component: PageStub },
        { path: 'new-password', component: PageStub },
      ]),
    ] });
    harness = await RouterTestingHarness.create();
    element = harness.fixture.nativeElement;
    document.body.appendChild(element);
  });

  afterEach(() => element.remove());

  const email = () => element.querySelector<HTMLInputElement>('input[type="email"]')!;
  const password = () => element.querySelector<HTMLInputElement>('input[autocomplete="current-password"], input[type="password"]')!;
  const submit = () => element.querySelector<HTMLButtonElement>('form button')!;

  async function settle() {
    await new Promise((done) => setTimeout(done));
    harness.detectChanges();
  }

  function fill() {
    for (const [field, value] of [[email(), 'kim@example.com'], [password(), 'fixture password']] as const) {
      field.value = value;
      field.dispatchEvent(new Event('input'));
    }
    harness.detectChanges();
  }

  function signInAs(status: 'member' | 'suspended' | 'joining') {
    spyOn(account, 'signIn').and.callFake(async () => {
      session.set({ status, pseudonym: status === 'joining' ? undefined : 'Alex' });
    });
  }

  it('provides the labelled email and password fields and recovery instructions', async () => {
    await harness.navigateByUrl('/sign-in');
    expect(email().labels?.[0].textContent?.trim()).toBe('Email');
    expect(email().autocomplete).toBe('username');
    expect(password().labels?.[0].textContent?.trim()).toBe('Password');
    expect(password().autocomplete).toBe('current-password');
    const toggle = element.querySelector<HTMLInputElement>('input[type="checkbox"]');
    expect(toggle?.checked).toBeFalse();
    expect(toggle?.labels?.[0].textContent?.trim()).toBe('Show password');
    toggle?.click();
    await settle();
    expect(password().type).toBe('text');
    expect(element.textContent).toContain('Ask the admin for a recovery link. The portal sends no email.');
    expect(element.textContent).toContain('Accounts are by invitation only.');
  });

  it('shows both empty-field errors and focuses email without sending a request', async () => {
    await harness.navigateByUrl('/sign-in');
    submit().click();
    await settle();
    expect(element.textContent).toContain('Enter your email address.');
    expect(element.textContent).toContain('Enter your password.');
    expect(document.activeElement).toBe(email());
    expect(account.calls).toEqual([]);
  });

  it('clears and focuses the password field after a generic credentials error', async () => {
    account.fail('signIn', 'wrongCredentials');
    await harness.navigateByUrl('/sign-in');
    fill();
    submit().click();
    await settle();
    expect(element.querySelector('[role="alert"]')?.textContent).toContain('Email or password is wrong.');
    expect(email().value).toBe('kim@example.com');
    expect(password().value).toBe('');
    expect(document.activeElement).toBe(password());
  });

  for (const [problem, copy] of [
    ['tooMany', 'Too many attempts. Wait a few minutes and try again.'],
    ['unreachable', "That didn't work. The server is not responding. Check your connection and try again."],
  ] as const) {
    it(`keeps the fields and allows retry after ${problem}`, async () => {
      account.fail('signIn', problem);
      await harness.navigateByUrl('/sign-in');
      fill();
      submit().click();
      await settle();
      expect(element.querySelector('[role="alert"]')?.textContent).toContain(copy);
      expect(email().value).toBe('kim@example.com');
      expect(password().value).toBe('fixture password');
      submit().click();
      await settle();
      expect(account.calls.length).toBe(2);
    });
  }

  it('keeps the pending form and ignores another submit during its own sign-in', async () => {
    account.wait('signIn');
    await harness.navigateByUrl('/sign-in');
    fill();
    submit().click();
    await settle();
    session.set({ status: 'member', pseudonym: 'Alex' });
    await settle();
    expect(element.textContent).not.toContain('You are already signed in');
    expect(submit()?.textContent?.trim()).toBe('Signing in…');
    expect(submit()?.getAttribute('aria-disabled')).toBe('true');
    expect(email()?.value).toBe('kim@example.com');
    expect(password()?.value).toBe('fixture password');
    submit()?.click();
    expect(account.calls.length).toBe(1);
  });

  it('returns to the remembered route and announces an explicit sign-in', async () => {
    signInAs('suspended');
    await harness.navigateByUrl('/games?genre=rpg');
    await harness.navigateByUrl('/sign-in');
    fill();
    submit().click();
    await settle();
    expect(session.refreshCalls).toBe(1);
    expect(TestBed.inject(Router).url).toBe('/games?genre=rpg');
    expect(TestBed.inject(ShellMessages).announcement()).toBe('You are signed in as Alex.');
  });

  it('ignores return targets in the query and fragment', async () => {
    signInAs('member');
    await harness.navigateByUrl('/sign-in?returnUrl=https://example.com/&next=/admin/members#/account');
    fill();
    submit().click();
    await settle();
    expect(TestBed.inject(Router).url).toBe('/games');
  });

  for (const route of ['/join', '/new-password']) {
    it(`uses the catalogue instead of returning to ${route}`, async () => {
      signInAs('member');
      await harness.navigateByUrl(route);
      await harness.navigateByUrl('/sign-in');
      fill();
      submit().click();
      await settle();
      expect(TestBed.inject(Router).url).toBe('/games');
    });
  }

  it('sends a joining account to the join page instead of its previous page', async () => {
    signInAs('joining');
    await harness.navigateByUrl('/games');
    await harness.navigateByUrl('/sign-in');
    fill();
    submit().click();
    await settle();
    expect(TestBed.inject(Router).url).toBe('/join');
  });

  it('shows the already signed-in message without announcing a fresh sign-in', async () => {
    session.set({ status: 'member', pseudonym: 'Alex' });
    await harness.navigateByUrl('/sign-in');
    expect(element.querySelector('h1')?.textContent).toBe('You are already signed in');
    expect(element.textContent).toContain('Signed in as Alex.');
    expect(element.querySelector('a[href="/games"]')?.textContent?.trim()).toBe('Back to games');
    expect(element.querySelector('form')).toBeNull();
    expect(TestBed.inject(ShellMessages).announcement()).toBe('');
  });
});
