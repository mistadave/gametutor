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
});
