import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ICONS } from '@shared/ui/icon/icons';
import { LinkLanguage, TutorialLink } from '../../model/link';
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

/** One line in a wide row, more than three in a narrow one. */
const SENTENCE = 'This guide shows every boss of the game in the order in which they are met.';

/** What "My links" hands to a row of its own. */
const OWN = { game: { slug: 'elden-ring', name: 'Elden Ring' }, headingLevel: 2 };

const REMOVED = { removedAt: new Date(2026, 11, 29, 12, 0), removalReason: 'Off topic: it is about another game.' };

/** A page that puts something of its own into the row. */
@Component({
  imports: [LinkRowComponent],
  template: `<app-link-row [link]="link">
    @if (filled) {
      <p class="added">Of the page</p>
    }
  </app-link-row>`,
})
class PageStub {
  readonly link = SAMPLE;
  filled = true;
}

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

  async function resize(width: number) {
    element.style.width = `${width}px`;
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

  it('says what the material is and where it leads, with a symbol for the eyes only', async () => {
    await show({ type: 'wiki', language: 'en' });

    expect(text('.meta')).toBe('Wiki · English · example.com');
    const icon = element.querySelector('.meta app-icon')!;
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.querySelector('path')?.getAttribute('d')).toBe(icons['book-open']?.[0]);
  });

  it('keeps the line breaks of a description and needs no button for three lines', async () => {
    await show({ description: 'one\ntwo\nthree' });

    expect(description().textContent).toBe('one\ntwo\nthree');
    expect(description().getBoundingClientRect().height).toBe(3 * parseFloat(getComputedStyle(description()).lineHeight));
    expect(button()).toBeNull();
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

  it('shows a description of 500 characters in full after "Show more"', async () => {
    const long = 'x'.repeat(500);
    await show({ description: long }, 300);
    const closed = description().clientHeight;

    await press();

    expect(description().textContent).toBe(long);
    expect(cut()).toBeFalse();
    expect(description().clientHeight).toBeGreaterThan(closed);
  });

  it('adds and takes away the button when only the width changes', async () => {
    await show({ description: SENTENCE });
    expect(button()).toBeNull();

    await resize(160);
    expect(plain(button())).toContain('Show more');

    await resize(600);
    expect(button()).toBeNull();
  });

  it('has no button after "Show less" when the row has become wide enough meanwhile', async () => {
    await show({ description: SENTENCE }, 160);
    await press();

    await resize(600);
    await press();

    expect(button()).toBeNull();
  });

  it('measures again when the description changes', async () => {
    await show({ description: 'one\ntwo\nthree' });

    fixture.componentRef.setInput('link', { ...SAMPLE, description: 'one\ntwo\nthree\nfour' });
    await settle();

    expect(plain(button())).toContain('Show more');
  });

  it('lists the tags under the hidden label "Tags"', async () => {
    await show({ tags: ['boss', 'guide'] });

    expect(element.querySelector('ul')?.getAttribute('aria-label')).toBe('Tags');
    expect([...element.querySelectorAll('li app-tag')].map(plain)).toEqual(['boss', 'guide']);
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

  const languages: [LinkLanguage, string | null][] = [
    ['de', 'de'],
    ['en', 'en'],
    ['fr', 'fr'],
    ['it', 'it'],
    ['other', null],
  ];
  for (const [language, lang] of languages) {
    it(`marks title and description with lang ${lang} for "${language}"`, async () => {
      await show({ language, description: 'Text' });

      expect(element.querySelector('h3 a span')!.getAttribute('lang')).toBe(lang);
      expect(description().getAttribute('lang')).toBe(lang);
    });
  }

  it('shows markup in title, description, tag and pseudonym as text', async () => {
    const markup = '<img src=x>';
    await show({ title: markup, description: markup, tags: [markup], pseudonym: markup });

    expect(text('h3 a span')).toBe(markup);
    expect(text('.description')).toBe(markup);
    expect(text('app-tag')).toBe(markup);
    expect(text('.byline')).toContain(`Added by ${markup} on`);
    expect(element.querySelector('img')).toBeNull();
  });

  it('names the game of an own link above the meta line, under h2 and without a pseudonym', async () => {
    await show({}, 600, OWN);
    const heading = element.querySelector('h2')!;

    expect(element.querySelector('h3')).toBeNull();
    expect(plain(heading)).toBe('A guide (opens in new tab)');
    expect(getComputedStyle(heading).fontSize).toBe('16px');
    expect(getComputedStyle(heading).fontFamily).toContain('Atkinson');
    fixture.componentInstance.focusTitle();
    expect(document.activeElement).toBe(heading);

    expect(text('.game')).toBe('Game: Elden Ring');
    expect(element.querySelector('.game a')!.getAttribute('href')).toBe('/games/elden-ring');
    expect(element.querySelector('.game')!.nextElementSibling).toBe(element.querySelector('.meta'));
    expect(text('.byline')).toBe('Added on 28 Dec 2026 · 0 upvotes');
  });

  it('tells the author of a removed link that the admin removed it, when and why', async () => {
    await show(REMOVED, 600, OWN);
    const notice = element.querySelector('app-notice')!;

    expect(text('.title app-tag')).toBe('Removed');
    expect(plain(notice)).toBe('Removed by the admin on 29 Dec 2026. Reason: Off topic: it is about another game.');
    expect(notice.classList).toContain('alert');
    expect(element.querySelector('[role]:not(app-icon, app-icon *)')).toBeNull();
  });

  it('says "Removed on" for a removed link without a game, with the pseudonym in the byline', async () => {
    await show(REMOVED);

    expect(text('.title app-tag')).toBe('Removed');
    expect(text('app-notice')).toBe('Removed on 29 Dec 2026. Reason: Off topic: it is about another game.');
    expect(text('.byline')).toBe('Added by Kim on 28 Dec 2026 · 0 upvotes');
  });

  it('shows neither tag nor notice for a link that is not removed, and no game without one', async () => {
    await show();

    expect(element.querySelector('app-tag')).toBeNull();
    expect(element.querySelector('app-notice')).toBeNull();
    expect(element.querySelector('.game')).toBeNull();
    expect(element.querySelector('h2')).toBeNull();
    expect(element.querySelector('h3')).not.toBeNull();
  });

  for (const filled of [true, false]) {
    it(`puts what the page adds below the byline, ${filled ? 'after a gap' : 'and leaves no gap without it'}`, () => {
      const page = TestBed.createComponent(PageStub);
      page.componentInstance.filled = filled;
      page.detectChanges();
      const host: HTMLElement = page.nativeElement;
      document.body.appendChild(host);
      const box = host.querySelector('app-link-row')!;
      const byline = box.querySelector('.byline')!;
      const style = getComputedStyle(box);
      const below = parseFloat(style.paddingBottom) + parseFloat(style.borderBottomWidth);

      if (filled) {
        expect(byline.nextElementSibling?.textContent).toBe('Of the page');
      } else {
        expect(box.getBoundingClientRect().bottom - byline.getBoundingClientRect().bottom).toBeCloseTo(below, 0);
      }
      host.remove();
    });
  }

  it('shows markup in the reason and in the name of the game as text', async () => {
    const markup = '<img src=x>';
    await show({ ...REMOVED, removalReason: markup }, 600, { ...OWN, game: { slug: 'x', name: markup } });

    expect(text('app-notice')).toContain(`Reason: ${markup}`);
    expect(text('.game a')).toBe(markup);
    expect(element.querySelector('img')).toBeNull();
  });
});
