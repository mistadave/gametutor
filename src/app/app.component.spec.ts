import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { AppComponent } from './app.component';
import { appConfig } from './app.config';
import { SessionService } from './core/session.service';
import { FakeSessionService } from './core/session.testing';
import { ShellMessages } from './core/shell-messages.service';
import { SupabaseService } from './core/supabase.service';
import { withAppName } from './core/title.strategy';

describe('AppComponent', () => {
  let session: FakeSessionService;

  beforeEach(() => {
    session = new FakeSessionService();
    TestBed.configureTestingModule({ providers: [
      provideRouter([]), { provide: SessionService, useValue: session },
    ] });
  });

  function shell(): HTMLElement {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function words(element: Element | null): string {
    return (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should hold the place where the pages appear inside the main area', () => {
    expect(shell().querySelector('main#main router-outlet')).not.toBeNull();
  });

  it('leads from the wordmark to the games', () => {
    const links = shell().querySelectorAll('header a');
    expect(links[0]?.getAttribute('href')).toBe('/games');
    expect(words(links[0] ?? null)).toBe('Gametutor');
    expect(links[0]?.querySelector('app-icon svg')).not.toBeNull();
  });

  it('credits Wikidata in the footer', () => {
    const footer = shell().querySelector('footer');
    expect(words(footer)).toContain('Game data from Wikidata (CC0).');
    const link = Array.from(footer?.querySelectorAll('a') ?? []).find((a) => words(a) === 'Wikidata');
    expect(link?.getAttribute('href')).toBe('https://www.wikidata.org');
    expect(link?.hasAttribute('target')).toBeFalse();
  });

  it('links to both legal texts in the footer, above the credit', () => {
    const footer = shell().querySelector('footer');
    const nav = footer?.firstElementChild;
    expect(nav?.tagName).toBe('NAV');
    expect(nav?.getAttribute('aria-label')).toBe('Legal');
    expect(Array.from(nav?.querySelectorAll('a') ?? [], (a) => [words(a), a.getAttribute('href')])).toEqual([
      ['User guidelines', '/guidelines'],
      ['Privacy notice', '/privacy'],
    ]);
  });

  it('gives the footer links a target of 44px and lets them wrap on a narrow screen', () => {
    const element = shell();
    // In the document, so that sizes are real.
    document.body.appendChild(element);
    element.style.width = '320px';
    const links = Array.from(element.querySelectorAll('footer nav a'));

    expect(links.length).toBe(2);
    for (const link of links) {
      expect(link.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    }
    expect(element.scrollWidth).toBeLessThanOrEqual(320);
    element.remove();
  });

  it('keeps no logo and no social link of the old shell', () => {
    const element = shell();
    expect(element.querySelector('img')).toBeNull();
    expect(element.innerHTML).not.toMatch(/angular logo|twitter|youtube/i);
  });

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

  it('offers to skip to the content before anything else', () => {
    const { element } = start();
    const first = element.querySelector('a[href], button, input, select, textarea, [tabindex]');
    expect(first?.textContent?.trim()).toBe('Skip to content');
    expect(first?.classList).toContain('skip-link');
  });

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

  it('leaves the focus alone on the first page load', async () => {
    const { wordmark, visit } = start();
    wordmark.focus();
    await visit('/games/elden-ring');
    expect(document.activeElement).toBe(wordmark);
  });

  it('leaves the focus alone when only the query changes', async () => {
    const { wordmark, visit } = start();
    await visit('/games');
    wordmark.focus();
    await visit('/games?q=zelda');
    await visit('/games?q=zelda&genre=rpg');
    await visit('/games');
    expect(document.activeElement).toBe(wordmark);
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

  it('keeps the live region mounted and only consumes notices on path changes', async () => {
    session.set({ status: 'member', pseudonym: 'Alex' });
    const { element, visit } = start();
    const messages = TestBed.inject(ShellMessages);
    await visit('/games');
    const status = element.querySelector('[role="status"]');
    expect(status?.textContent?.trim()).toBe('');
    messages.showOnNextPage('Welcome, Alex.');
    await visit('/games?genre=rpg');
    expect(status?.textContent?.trim()).toBe('');
    await visit('/games/elden-ring');
    expect(element.querySelector('[role="status"]')).toBe(status);
    expect(status?.textContent?.trim()).toBe('Welcome, Alex.');
    await visit('/games');
    expect(status?.textContent?.trim()).toBe('');
  });
});

describe('AppTitleStrategy', () => {
  // The app's own providers and routes. Only the backend is left out: these titles need no games.
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        { provide: SessionService, useValue: new FakeSessionService() },
        {
          provide: SupabaseService,
          useValue: { getClient: () => Promise.reject(new Error('no backend in this test')) },
        },
      ],
    });
    TestBed.inject(Title).setTitle('');
  });

  async function titleAt(address: string): Promise<string> {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(address);
    return TestBed.inject(Title).getTitle();
  }

  it('names the catalogue', async () => {
    expect(await titleAt('/games')).toBe('Games · Gametutor');
  });

  it('names an unknown address', async () => {
    expect(await titleAt('/no-such-page')).toBe('Page not found · Gametutor');
  });

  it('names the privacy notice', async () => {
    expect(await titleAt('/privacy')).toBe('Privacy notice · Gametutor');
  });

  it('names the user guidelines', async () => {
    expect(await titleAt('/guidelines')).toBe('User guidelines · Gametutor');
  });

  it('adds the app name to any title', () => {
    expect(withAppName('Elden Ring')).toBe('Elden Ring · Gametutor');
  });
});
