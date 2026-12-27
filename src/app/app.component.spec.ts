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

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should hold the place where the pages appear', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('router-outlet')).not.toBeNull();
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
