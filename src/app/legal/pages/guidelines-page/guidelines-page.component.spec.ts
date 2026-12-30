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

    // join_portal accepts version 3. A new version needs a migration first.
    expect(GUIDELINES_VERSION).toBe(3);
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

  it('says how a link is reported and what the admin can do about it and about games', () => {
    const text = render().textContent!.replace(/\s+/g, ' ');

    expect(text).toContain('members can report it with "Report link" on the game\'s page');
    expect(text).toContain('decided to dismiss the report or to remove the link');
    expect(text).toContain('also after the decision, unless the link itself is deleted');
    expect(text).toContain('take a game out of the public catalogue and show it again');
    expect(text).toContain('chat channel for moderators that something new is waiting. It holds nothing you wrote');
  });
});
