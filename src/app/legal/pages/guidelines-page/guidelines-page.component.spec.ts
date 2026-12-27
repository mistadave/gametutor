import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { GUIDELINES_VERSION } from '@core/guidelines';
import { GuidelinesPageComponent } from './guidelines-page.component';

describe('GuidelinesPageComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  function render(): HTMLElement {
    const fixture = TestBed.createComponent(GuidelinesPageComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('has a title, the version the database accepts and eight numbered sections', () => {
    const page = render();

    // join_portal accepts version 1. A new version needs a migration first.
    expect(GUIDELINES_VERSION).toBe(1);
    expect(page.querySelector('h1')?.textContent).toBe('User guidelines');
    expect(page.textContent).toContain(`Version ${GUIDELINES_VERSION} · Last updated `);
    expect(page.querySelector('time')?.getAttribute('datetime')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Array.from(page.querySelectorAll('h2'), (h) => h.textContent?.trim())).toEqual([
      '1. What Gametutor is for',
      '2. Your account and pseudonym',
      '3. What you can add',
      '4. What is not allowed',
      '5. Links to other sites',
      '6. What the admin can do',
      '7. If you disagree',
      '8. Changes to these guidelines',
    ]);
    expect(page.textContent).toContain('not legal advice');
  });

  it('presents adding links as coming, and announces no email', () => {
    const text = render().textContent?.replace(/\s+/g, ' ');

    expect(text).toContain('Adding links is not possible yet.');
    expect(text).not.toMatch(/e-?mail/i);
  });
});
