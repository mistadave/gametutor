import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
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
    expect(words(footer)).toBe('Game data from Wikidata (CC0).');
    const link = footer?.querySelector('a');
    expect(words(link ?? null)).toBe('Wikidata');
    expect(link?.getAttribute('href')).toBe('https://www.wikidata.org');
    expect(link?.hasAttribute('target')).toBeFalse();
  });

  it('keeps no logo and no social link of the old shell', () => {
    const element = shell();
    expect(element.querySelector('img')).toBeNull();
    expect(element.innerHTML).not.toMatch(/angular logo|twitter|youtube/i);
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

  it('adds the app name to any title', () => {
    expect(withAppName('Elden Ring')).toBe('Elden Ring · Gametutor');
  });
});
