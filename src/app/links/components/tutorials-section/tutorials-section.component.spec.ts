import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LinksApi, LinksError } from '../../data/links.api';
import { TutorialLink } from '../../model/link';
import { TutorialsSectionComponent } from './tutorials-section.component';

function link(id: string, part: Partial<TutorialLink> = {}): TutorialLink {
  return {
    id,
    url: `https://example.com/${id}`,
    title: `Link ${id}`,
    type: 'video',
    language: 'de',
    tags: [],
    description: '',
    pseudonym: 'Kim',
    createdAt: new Date(2026, 0, 1),
    upvotes: 0,
    removedAt: null,
    removalReason: null,
    ...part,
  };
}

describe('TutorialsSectionComponent', () => {
  let gameLinks: jasmine.Spy;
  let fixture: ComponentFixture<TutorialsSectionComponent>;
  let element: HTMLElement;

  beforeEach(() => {
    gameLinks = jasmine.createSpy('gameLinks').and.resolveTo([]);
    TestBed.configureTestingModule({ providers: [{ provide: LinksApi, useValue: { gameLinks } }] });
  });

  /** The read starts here, so a test tells the spy its answer before. */
  function create() {
    fixture = TestBed.createComponent(TutorialsSectionComponent);
    fixture.componentRef.setInput('slug', 'elden-ring');
    fixture.componentRef.setInput('gameName', 'Elden Ring');
    element = fixture.nativeElement;
    fixture.detectChanges();
  }

  /** Lets the read finish and renders the answer. */
  async function loaded() {
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function show(links: TutorialLink[]) {
    gameLinks.and.resolveTo(links);
    create();
    await loaded();
  }

  const count = () => element.querySelector('p[aria-live="polite"]')!.textContent;
  const titles = () => [...element.querySelectorAll('li h3 a')].map((a) => a.firstChild!.textContent);

  it('says "Loading links…" while the read has no answer', () => {
    gameLinks.and.returnValue(new Promise<TutorialLink[]>(() => undefined));
    create();

    expect(element.textContent).toContain('Loading links…');
    expect(element.querySelector('li')).toBeNull();
    expect(count()).toBe('');
  });

  it('shows the empty box when the game has no links', async () => {
    await show([]);

    expect(element.querySelector('h3')!.textContent).toBe('No tutorials yet');
    expect(element.textContent).toContain('Nobody has added a link for this game yet.');
    expect(element.querySelector('li')).toBeNull();
    expect(count()).toBe('');
  });

  it('counts one link', async () => {
    await show([link('a')]);

    expect(count()).toBe('1 link');
  });

  it('counts three links in a polite live region and shows them in the given order', async () => {
    await show([link('a'), link('b'), link('c')]);

    expect(count()).toBe('3 links');
    expect(titles()).toEqual(['Link a', 'Link b', 'Link c']);
  });

  it('leaves a removed link out of the list and the count', async () => {
    await show([link('a'), link('gone', { removedAt: new Date(2026, 0, 2) }), link('b')]);

    expect(titles()).toEqual(['Link a', 'Link b']);
    expect(count()).toBe('2 links');
  });

  it('shows the error box with "Reload links" when the read fails, and logs the error', async () => {
    const consoleError = spyOn(console, 'error');
    gameLinks.and.rejectWith(new LinksError('unreachable'));
    create();
    await loaded();

    expect(element.textContent).toContain("Links can't be loaded");
    const button = [...element.querySelectorAll('button')].find((b) => b.textContent === 'Reload links');
    expect(button).toBeTruthy();
    expect(element.querySelector('li')).toBeNull();
    expect(count()).toBe('');
    expect(consoleError).toHaveBeenCalledOnceWith(jasmine.any(LinksError));
  });

  it('moves the focus to the heading on "Reload links", shows "Loading links…" and then the rows', async () => {
    gameLinks.and.rejectWith(new LinksError('unreachable'));
    create();
    await loaded();

    document.body.appendChild(element);
    try {
      gameLinks.and.resolveTo([link('a')]);
      const button = [...element.querySelectorAll('button')].find((b) => b.textContent === 'Reload links')!;
      button.click();
      fixture.detectChanges();

      expect(document.activeElement).toBe(element.querySelector('h2'));
      expect(element.textContent).toContain('Loading links…');

      await loaded();

      expect(titles()).toEqual(['Link a']);
      expect(count()).toBe('1 link');
    } finally {
      element.remove();
    }
  });

  it('keeps the rows while a reload has no answer', async () => {
    await show([link('a')]);

    gameLinks.and.returnValue(new Promise<TutorialLink[]>(() => undefined));
    fixture.componentInstance['links'].reload();
    fixture.detectChanges();

    expect(titles()).toEqual(['Link a']);
    expect(element.textContent).not.toContain('Loading links…');
  });
});
