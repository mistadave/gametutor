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

  it('has a title, the version and ten numbered sections', async () => {
    const page = await render();

    expect(page.querySelector('h1')?.textContent).toBe('Privacy notice');
    expect(page.textContent).toContain('Version 2 · Last updated ');
    expect(page.querySelector('time')?.getAttribute('datetime')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(headings(page)).toEqual(SECTIONS);
    expect(page.textContent).toContain('not legal advice');
  });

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

  it('says who sees a link, why it is stored and how long it is kept', async () => {
    const page = await render();

    expect(texts(page, 4, 'li')[0]).toBe(
      'Your pseudonym and your links: everyone can see them. A link the admin removed, and the ' +
        'reason, are seen only by you and the admin.',
    );
    expect(texts(page, 6, 'li')).toContain(
      "Links: to show them on the game's page and to keep a removed address from being added again.",
    );
    const kept = texts(page, 8, 'li');
    expect(kept).toContain(
      'Links: a link you delete is removed from the database at once. A link the admin removed is ' +
        'kept, so that it can be restored.',
    );
    expect(kept.join(' ')).toContain('as a file with the accounts, games, proposals and links, but without');
    expect(texts(page, 9, 'p').at(-1)).toBe(
      'You can edit or delete your own links on "My links", unless your account is suspended or the ' +
        'admin removed the link. What you added may remain after your account is deleted, shown as ' +
        '"former member". Your pseudonyms stay reserved, and the log of sign-in events and older ' +
        'backups may still hold your data.',
    );
  });

  it('describes game proposal records, access and the Wikidata search request', async () => {
    const text = (await render()).textContent!.replace(/\s+/g, ' ');
    expect(text).toContain('each game you propose, its Wikidata ID and catalogue details');
    expect(text).toContain('whether a Wikidata entry is already pending, approved or rejected');
    expect(text).toContain("the proposer's account");
    expect(text).toContain('the portal server sends the search terms to Wikidata');
    expect(text).toContain('accounts, games, proposals and links');
  });

  it('says when the browser asks YouTube for a title, and what YouTube then sees', async () => {
    expect(texts(await render(), 5, 'p')).toContain(
      'When you enter the address of a YouTube video or playlist while adding a link, your browser ' +
        'asks YouTube, which belongs to Google, for its title. YouTube then sees your IP address, ' +
        "your browser's identification, the address of this portal and which video or playlist you " +
        'asked about. This happens only while a link is being added, never when somebody views a page.',
    );
  });

  it('describes the stored votes and leaves reporting out', async () => {
    const text = (await render()).textContent?.replace(/\s+/g, ' ');

    expect(text).not.toMatch(/once members can|until then/i);
    expect(text).toContain('each link you upvote and when you voted, linked to your account');
    expect(text).not.toMatch(/report/i);
  });

  it('shows the contact in the first section as plain text', async () => {
    const page = await render();

    expect(page.querySelector('section')?.textContent).toContain('Ask in the group chat');
    expect(alert(page)).toBeNull();
    expect(page.textContent).not.toContain('[Contact not set yet]');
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

  it('shows neither contact nor placeholder while the setting loads, for 10 seconds at most', async () => {
    const deadline = new AbortController();
    const timeout = spyOn(AbortSignal, 'timeout').and.returnValue(deadline.signal);
    load.and.callFake(
      (signal) =>
        new Promise((_resolve, reject) => signal?.addEventListener('abort', () => reject(signal.reason))),
    );
    fixture = TestBed.createComponent(PrivacyPageComponent);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelectorAll('h2').length).toBe(10);
    expect(alert(page)).toBeNull();
    expect(page.textContent).not.toContain('[Contact not set yet]');
    expect(timeout).toHaveBeenCalledOnceWith(10_000);

    deadline.abort();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(alert(page)?.textContent).toContain('[Contact not set yet]');
  });
});
