import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { AccessGateComponent } from './access-gate.component';
import { SessionService } from './core/session.service';
import type { SessionStatus } from './core/session.service';
import { FakeSessionService } from './core/session.testing';
import { IconComponent } from './shared/ui/icon/icon.component';

describe('AccessGateComponent', () => {
  let created: number;
  let session: FakeSessionService;

  @Component({ template: '<p>Protected content</p>' })
  class ProtectedPage {
    constructor() { created++; }
  }

  beforeEach(() => {
    created = 0;
    session = new FakeSessionService();
    TestBed.configureTestingModule({ providers: [
      { provide: SessionService, useValue: session },
      provideRouter([
        { path: 'account', component: AccessGateComponent, data: { access: 'signedIn' },
          children: [{ path: '', component: ProtectedPage }] },
        { path: 'admin/members', component: AccessGateComponent, data: { access: 'admin' },
          children: [{ path: '', component: ProtectedPage }] },
      ]),
    ] });
  });

  const cases: { status: SessionStatus; account: string; admin: string }[] = [
    { status: 'unknown', account: 'Checking your sign-in…', admin: 'Checking your sign-in…' },
    { status: 'signedOut', account: 'Sign in to continue', admin: 'Sign in to continue' },
    { status: 'joining', account: 'Finish joining first', admin: "You can't open this page" },
    { status: 'member', account: 'Protected content', admin: "You can't open this page" },
    { status: 'suspended', account: 'Protected content', admin: "You can't open this page" },
    { status: 'admin', account: 'Protected content', admin: 'Protected content' },
    { status: 'detailsUnavailable', account: 'Protected content', admin: "Your account can't be loaded" },
  ];

  for (const { status, account, admin } of cases) {
    for (const [path, expected] of [['/account', account], ['/admin/members', admin]]) {
      it(`shows ${expected} to ${status} at ${path}`, async () => {
        session.set({ status });
        const harness = await RouterTestingHarness.create(path);
        const element = harness.routeNativeElement;
        expect(element?.textContent).toContain(expected);
        expect(created).toBe(expected === 'Protected content' ? 1 : 0);
        expect(TestBed.inject(Router).url).toBe(path);
      });
    }
  }

  it('creates the child after checking and removes it when the session ends', async () => {
    session.set({ status: 'unknown' });
    const harness = await RouterTestingHarness.create('/account');
    const element = harness.routeNativeElement!;
    expect(element.textContent).toContain('Checking your sign-in…');
    expect(created).toBe(0);

    session.set({ status: 'member' });
    harness.detectChanges();
    expect(element.textContent).toContain('Protected content');
    expect(created).toBe(1);

    session.set({ status: 'signedOut' });
    harness.detectChanges();
    expect(element.textContent).not.toContain('Protected content');
    expect(element.querySelector('h1')?.textContent).toBe('Sign in to continue');
    expect(element.textContent).toContain('You need to be signed in to see this page.');
    expect(element.querySelector('a[href="/sign-in"]')?.textContent?.trim()).toBe('Sign in');
  });

  it('explains why a joining account cannot open the page', async () => {
    session.set({ status: 'joining' });
    const harness = await RouterTestingHarness.create('/account');
    const element = harness.routeNativeElement!;
    expect(element.querySelector('h1')?.textContent).toBe('Finish joining first');
    const icon = harness.fixture.debugElement.query(By.directive(IconComponent))?.componentInstance as IconComponent | undefined;
    expect(icon?.name()).toBe('warning-diamond');
    expect(element.textContent).toContain('Create your account to open this page.');
    expect(element.querySelector('a[href="/join"]')?.textContent?.trim()).toBe('Finish joining');
  });

  it('explains an admin-only refusal with a link back to games', async () => {
    session.set({ status: 'member' });
    const harness = await RouterTestingHarness.create('/admin/members');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe("You can't open this page");
    expect(harness.routeNativeElement?.textContent).toContain('Only the admin can open this page.');
    expect(harness.routeNativeElement?.querySelector('a[href="/games"]')?.textContent?.trim()).toBe('Back to games');
  });

  it('lets an admin retry a failed details check without creating the child early', async () => {
    session.set({ status: 'detailsUnavailable' });
    const reload = spyOn(session, 'refresh').and.callFake(async () => {
      session.set({ status: 'admin' });
      return session.state();
    });
    const harness = await RouterTestingHarness.create('/admin/members');
    const element = harness.routeNativeElement!;
    expect(created).toBe(0);
    expect(element.querySelector('[role="alert"] h1')?.textContent).toBe("Your account can't be loaded");
    const button = element.querySelector('button');
    expect(button?.textContent?.trim()).toBe('Reload account');
    button?.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(reload).toHaveBeenCalledTimes(1);
    expect(created).toBe(1);
  });
});
