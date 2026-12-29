import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ICONS } from '@shared/ui/icon/icons';
import { TutorialLink } from '../../model/link';
import { LinkRowComponent } from './link-row.component';

// Widened, so that the spec states the names itself.
const icons: Record<string, readonly string[]> = ICONS;

const SAMPLE: TutorialLink = {
  id: 'link-1',
  url: 'https://www.example.com/guide',
  title: 'A guide',
  type: 'video',
  language: 'de',
  tags: [],
  description: '',
  pseudonym: 'Kim',
  createdAt: new Date(2026, 11, 28, 12, 0),
  upvotes: 0,
  removedAt: null,
  removalReason: null,
};

/** What "My links" hands to a row of its own. */
const OWN = { game: { slug: 'elden-ring', name: 'Elden Ring' }, headingLevel: 2 };

const REMOVED = { removedAt: new Date(2026, 11, 29, 12, 0), removalReason: 'Off topic: it is about another game.' };

describe('LinkRowComponent', () => {
  let fixture: ComponentFixture<LinkRowComponent>;
  let element: HTMLElement;

  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));

  /** The row measures after the browser has laid it out, so two frames have to pass. */
  async function settle() {
    fixture.detectChanges();
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    fixture.detectChanges();
  }

  async function show(part: Partial<TutorialLink> = {}, width = 600, inputs: Record<string, unknown> = {}) {
    fixture = TestBed.createComponent(LinkRowComponent);
    element = fixture.nativeElement;
    element.style.width = `${width}px`;
    fixture.componentRef.setInput('link', { ...SAMPLE, ...part });
    for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
    await settle();
  }

  const plain = (node: Element | null) => node?.textContent?.replace(/\s+/g, ' ').trim();
  const text = (selector: string) => plain(element.querySelector(selector));
  const button = () => element.querySelector('button');
  const description = () => element.querySelector<HTMLElement>('.description')!;
  const cut = () => description().scrollHeight > description().clientHeight;

  async function press() {
    button()!.click();
    await settle();
  }

  it('opens the material in a new tab from the title', async () => {
    await show();
    const heading = element.querySelector('h3')!;
    const link = heading.querySelector('a')!;

    expect(link.getAttribute('href')).toBe('https://www.example.com/guide');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(plain(link)).toBe('A guide (opens in new tab)');
    expect(link.querySelector('app-icon path')?.getAttribute('d')).toBe(icons['external-link']?.[0]);
    expect(getComputedStyle(heading).fontSize).toBe('16px');
    expect(getComputedStyle(heading).fontFamily).toContain('Atkinson');
    fixture.componentInstance.focusTitle();
    expect(document.activeElement).toBe(heading);
  });

  it('cuts a fourth line and shows it after "Show more"', async () => {
    await show({ description: 'one\ntwo\nthree\nfour' });

    expect(cut()).toBeTrue();
    expect(plain(button())).toBe('Show more of the description of A guide');
    expect(text('button .visually-hidden')).toBe('of the description of A guide');
    expect(button()!.getAttribute('aria-expanded')).toBe('false');

    await press();
    expect(cut()).toBeFalse();
    expect(plain(button())).toBe('Show less of the description of A guide');
    expect(button()!.getAttribute('aria-expanded')).toBe('true');

    await press();
    expect(cut()).toBeTrue();
    expect(button()!.getAttribute('aria-expanded')).toBe('false');
  });

  it('leaves out the tags and the description it does not have', async () => {
    await show();

    expect(element.querySelector('ul')).toBeNull();
    expect(element.querySelector('.description')).toBeNull();
    expect(button()).toBeNull();
  });

  const bylines: [string, Partial<TutorialLink>, string][] = [
    ['no upvote', {}, 'Added by Kim on 28 Dec 2026 · 0 upvotes'],
    ['one upvote', { upvotes: 1 }, 'Added by Kim on 28 Dec 2026 · 1 upvote'],
    ['two upvotes', { upvotes: 2 }, 'Added by Kim on 28 Dec 2026 · 2 upvotes'],
    ['no pseudonym', { pseudonym: null }, 'Added by former member on 28 Dec 2026 · 0 upvotes'],
  ];
  for (const [when, part, byline] of bylines) {
    it(`says who added it and when, with ${when}`, async () => {
      await show(part);

      expect(text('.byline')).toBe(byline);
    });
  }

  it('tells the author of a removed link that the admin removed it, when and why', async () => {
    await show(REMOVED, 600, OWN);
    const notice = element.querySelector('app-notice')!;

    expect(text('.title app-tag')).toBe('Removed');
    expect(plain(notice)).toBe('Removed by the admin on 29 Dec 2026. Reason: Off topic: it is about another game.');
    expect(notice.classList).toContain('alert');
    expect(element.querySelector('[role]:not(app-icon, app-icon *)')).toBeNull();
  });
});
