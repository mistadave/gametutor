import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { AppComponent } from './app.component';
import { SessionService } from './core/session.service';
import { FakeSessionService } from './core/session.testing';

describe('AppComponent', () => {
  let session: FakeSessionService;

  beforeEach(() => {
    session = new FakeSessionService();
    TestBed.configureTestingModule({ providers: [
      provideRouter([]), { provide: SessionService, useValue: session },
    ] });
  });

  function words(element: Element | null): string {
    return (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  it('shows the suspension reason as text and only while suspended', () => {
    session.set({ status: 'suspended', pseudonym: 'Alex', suspensionReason: '<img src=x>\nReason' });
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    const notice = () => element.querySelector('aside[aria-label="Account notice"]');
    expect(words(notice())).toContain('Your account is suspended');
    expect(words(notice())).toContain("You can still browse, but you can't contribute.");
    expect(words(notice())).toContain('Reason: <img src=x> Reason');
    expect(notice()?.querySelector('img, [role="alert"]')).toBeNull();
    session.set({ status: 'member', pseudonym: 'Alex' });
    fixture.detectChanges();
    expect(notice()).toBeNull();
  });
});

describe('AppComponent with the keyboard', () => {
  @Component({ template: '' })
  class PageStub {}

  let session: FakeSessionService;

  beforeEach(() => {
    session = new FakeSessionService();
    TestBed.configureTestingModule({
      providers: [
        { provide: SessionService, useValue: session },
        provideRouter([
          { path: 'games', component: PageStub },
          { path: 'games/:slug', component: PageStub },
          { path: 'account', component: PageStub },
          { path: 'my-links', component: PageStub },
          { path: 'admin/members', component: PageStub },
        ]),
      ],
    });
  });

  function start() {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const router = TestBed.inject(Router);
    return {
      element,
      router,
      main: element.querySelector('main') as HTMLElement,
      wordmark: element.querySelector('header a') as HTMLElement,
      async visit(address: string): Promise<void> {
        await router.navigateByUrl(address);
        await fixture.whenStable();
        fixture.detectChanges();
      },
      settle: async () => {
        await fixture.whenStable();
        fixture.detectChanges();
      },
    };
  }

  function skipLink(element: HTMLElement): HTMLAnchorElement | null {
    return element.querySelector<HTMLAnchorElement>('a.skip-link');
  }

  it('moves the focus into the content with the skip link, without leaving the page', async () => {
    const { element, router, main, visit } = start();
    await visit('/games?genre=rpg');
    const link = skipLink(element);
    expect(link).not.toBeNull();
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    link?.dispatchEvent(click);
    expect(click.defaultPrevented).toBeTrue();
    expect(document.activeElement).toBe(main);
    expect(router.url).toBe('/games?genre=rpg');
  });

  it('puts the focus in the content after a change to another page, without scrolling', async () => {
    const { main, wordmark, visit } = start();
    await visit('/games');
    wordmark.focus();
    const focus = spyOn(main, 'focus').and.callThrough();
    await visit('/games/elden-ring');
    expect(focus).toHaveBeenCalledOnceWith({ preventScroll: true });
    expect(document.activeElement).toBe(main);
  });

  for (const [from, to] of [
    ['/games?genre=rpg', '/games?genre=rpg'],
    ['/account', '/games'],
    ['/my-links', '/games'],
    ['/games/elden-ring', '/games/elden-ring'],
    ['/admin/members', '/games'],
  ]) {
    it(`signs out once from ${from}, announces it, and focuses content`, async () => {
      session.set({ status: 'admin', pseudonym: 'Alex' });
      const { element, main, router, visit, settle } = start();
      await visit(from);
      const button = element.querySelector<HTMLButtonElement>('header button');
      button?.focus();
      button?.click();
      await settle();
      expect(session.signOutCalls).toBe(1);
      expect(router.url).toBe(to);
      expect(element.querySelector('[role="status"]')?.textContent).toContain('You are signed out.');
      expect(document.activeElement).toBe(main);
    });
  }
});
