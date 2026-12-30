import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AppConfig, AppConfigService } from '@core/app-config';
import { PrivacyPageComponent } from './privacy-page.component';

const SECTIONS = [
  '1. Who is responsible and how to reach them',
  '2. What is stored when you only browse',
  '3. What is stored about members',
  '4. Who can see it',
  '5. Storage in your browser',
  '6. Why it is stored',
  '7. Services that process the data',
  '8. How long it is kept, including backups',
  '9. Your rights',
  '10. Changes to this notice',
];

describe('PrivacyPageComponent', () => {
  let load: jasmine.Spy<AppConfigService['load']>;
  let fixture: ComponentFixture<PrivacyPageComponent>;

  beforeEach(() => {
    load = jasmine.createSpy('load').and.resolveTo({ privacyContact: 'Ask in the group chat' });
    TestBed.configureTestingModule({ providers: [{ provide: AppConfigService, useValue: { load } }] });
    // The failure cases log the raw error.
    spyOn(console, 'error');
  });

  async function render(): Promise<HTMLElement> {
    fixture = TestBed.createComponent(PrivacyPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function headings(page: HTMLElement): (string | undefined)[] {
    return Array.from(page.querySelectorAll('h2'), (h) => h.textContent?.trim());
  }

  function alert(page: HTMLElement): HTMLElement | null {
    return page.querySelector<HTMLElement>('app-notice');
  }

  /** The texts of one kind of element in a numbered section, with single spaces. */
  function texts(page: HTMLElement, section: number, selector: 'li' | 'p'): string[] {
    const found = page.querySelectorAll('section')[section - 1]?.querySelectorAll(selector) ?? [];
    return Array.from(found, (element) => element.textContent!.replace(/\s+/g, ' ').trim());
  }

  it('names what is stored about a link', async () => {
    const stored = texts(await render(), 3, 'li');

    expect(stored).toContain(
      'the links you add: address, title, type, language, tags, description and when you added them',
    );
    expect(stored).toContain(
      'for each of these links, the game it is listed under and a fingerprint of a simplified form ' +
        'of its address, by which the same address is recognised again',
    );
    expect(stored).toContain('if the admin removes one of your links, the reason and the time');
  });

  it('names what is stored about a report, who sees it, how long, and what the chat notice holds', async () => {
    const page = await render();

    expect(texts(page, 3, 'li')).toContain(
      'each link you report: the link, the reason you choose, your note if you add one, your account ' +
        'and when you sent it. A decision adds the deciding admin, the time and whether the report was ' +
        'dismissed or the link removed.',
    );
    expect(texts(page, 4, 'li').join(' ')).toContain(
      'The queue does not show who sent a report, but the database stores it, so the admin can find it there.',
    );
    expect(texts(page, 7, 'p').join(' ')).toContain(
      'It holds no pseudonym, email address, reason, note, title or other text of a member',
    );
    expect(texts(page, 8, 'li').join(' ')).toContain(
      'When your account is deleted, your reports and decisions stay without your account; the reason ' +
        'and the note stay.',
    );
  });

  it('says when the browser asks YouTube for a title, and what YouTube then sees', async () => {
    expect(texts(await render(), 5, 'p')).toContain(
      'When you enter the address of a YouTube video or playlist while adding a link, your browser ' +
        'asks YouTube, which belongs to Google, for its title. YouTube then sees your IP address, ' +
        "your browser's identification, the address of this portal and which video or playlist you " +
        'asked about. This happens only while a link is being added, never when somebody views a page.',
    );
  });

  it('shows markup in the contact literally', async () => {
    load.and.resolveTo({ privacyContact: '<b>the admin</b>' });
    const page = await render();

    expect(page.querySelector('b')).toBeNull();
    expect(page.querySelector('section')?.textContent).toContain('<b>the admin</b>');
  });

  const without: [string, () => Promise<Partial<AppConfig>>][] = [
    ['empty', () => Promise.resolve({ privacyContact: '' })],
    ['only spaces', () => Promise.resolve({ privacyContact: '  ' })],
    ['missing', () => Promise.resolve({})],
    ['not loadable', () => Promise.reject(new Error('config.json could not be loaded: status 404'))],
  ];
  for (const [name, answer] of without) {
    it(`marks a contact that is ${name} with an alert, and keeps all text`, async () => {
      load.and.callFake(answer);
      const page = await render();

      expect(alert(page)?.textContent).toContain('[Contact not set yet]');
      expect(alert(page)?.querySelector('app-icon')).not.toBeNull();
      expect(headings(page)).toEqual(SECTIONS);
    });
  }
});
