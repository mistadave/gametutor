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

  /** The text of one numbered section without its heading, with single spaces. */
  function section(page: HTMLElement, number: number): string | undefined {
    const text = page.querySelectorAll('section')[number - 1]?.querySelector('p')?.textContent;
    return text?.replace(/\s+/g, ' ').trim();
  }

  it('has a title, the version the database accepts and eight numbered sections', () => {
    const page = render();

    // join_portal accepts version 2. A new version needs a migration first.
    expect(GUIDELINES_VERSION).toBe(2);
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

  it('says what a link is for and that it is public under the pseudonym', () => {
    expect(section(render(), 3)).toBe(
      'Members can add links to helpful material about games, such as videos, articles, wikis, ' +
        'forum threads and tools. A link has to help with the game it is listed under. Its title ' +
        'should say what is there. Everyone can see your links, with your pseudonym. You can edit ' +
        'or delete your own links on "My links".',
    );
  });

  it('says what the admin can do with a link and with an account', () => {
    expect(section(render(), 6)).toBe(
      'The admin invites members, can remove an invite that was not used, creates recovery links, ' +
        'can remove links and can suspend an account. A removed link is hidden from visitors. Its ' +
        'author sees the reason on "My links" and cannot change or delete it, and its address cannot ' +
        'be added to that game again. The admin can restore it. A suspension comes with a reason, ' +
        'which you see when you are signed in. While suspended you can still sign in and browse, but ' +
        'you cannot add, change or delete links or change your pseudonym. Links you added before stay ' +
        'visible. The admin can lift a suspension.',
    );
  });

  it('no longer presents links as coming, and announces no email, upvoting or reporting', () => {
    const text = render().textContent?.replace(/\s+/g, ' ');

    expect(text).not.toMatch(/not possible yet|is coming|once members can/i);
    expect(text).not.toMatch(/e-?mail|upvot|report/i);
  });
});
