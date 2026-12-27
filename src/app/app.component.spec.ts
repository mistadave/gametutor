import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { AppComponent } from './app.component';
import { appConfig } from './app.config';
import { SupabaseService } from './core/supabase.service';
import { withAppName } from './core/title.strategy';

describe('AppComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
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
    expect(links.length).toBe(1);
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
});

describe('AppComponent with the keyboard', () => {
  @Component({ template: '' })
  class PageStub {}

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'games', component: PageStub },
          { path: 'games/:slug', component: PageStub },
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
});

describe('AppTitleStrategy', () => {
  // The app's own providers and routes. Only the backend is left out: these titles need no games.
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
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
