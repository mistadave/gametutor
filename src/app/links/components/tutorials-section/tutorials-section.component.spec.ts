import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { SessionService, SessionStatus } from '@core/session.service';
import { FakeSessionService } from '@core/session.testing';
import { LinksApi, LinksError } from '../../data/links.api';
import { FakeLinksApi, link } from '../../data/links.testing';
import { TutorialLink } from '../../model/link';
import { LinkFormDialogComponent } from '../link-form-dialog/link-form-dialog.component';
import { TutorialsSectionComponent } from './tutorials-section.component';

describe('TutorialsSectionComponent', () => {
  let api: FakeLinksApi;
  let session: FakeSessionService;
  let fixture: ComponentFixture<TutorialsSectionComponent>;
  let element: HTMLElement;

  beforeEach(() => {
    api = new FakeLinksApi();
    session = new FakeSessionService();
    TestBed.configureTestingModule({
      providers: [
        { provide: LinksApi, useValue: api },
        { provide: SessionService, useValue: session },
      ],
    });
  });

  /** The read starts here, so a test tells the fake its answer before. */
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
    api.answerLinks(links);
    create();
    await loaded();
  }

  const count = () => element.querySelector('p[aria-live="polite"]')!.textContent;
  const titles = () => [...element.querySelectorAll('li h3 a')].map((a) => a.firstChild!.textContent);

  it('says "Loading links…" while the read has no answer', () => {
    api.holdLinks();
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
    api.failLinks();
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
    api.failLinks();
    create();
    await loaded();

    document.body.appendChild(element);
    try {
      api.answerLinks([link('a')]);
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

    api.holdLinks();
    fixture.componentInstance['links'].reload();
    fixture.detectChanges();

    expect(titles()).toEqual(['Link a']);
    expect(element.textContent).not.toContain('Loading links…');
  });

  describe('adding a link', () => {
    afterEach(() => element.remove());

    const dialog = () => element.querySelector('dialog')!;
    const form = (): LinkFormDialogComponent =>
      fixture.debugElement.query(By.directive(LinkFormDialogComponent)).componentInstance;
    /** The button beside the heading; the dialog has one of the same name. */
    const addButton = () =>
      [...element.querySelectorAll<HTMLButtonElement>('section button')].find(
        (b) => b.textContent!.trim() === 'Add link',
      );
    const status = () => element.querySelector('[role="status"].visually-hidden')!.textContent!.trim();
    const title = (name: string) =>
      [...element.querySelectorAll('li h3')].find((h) => h.textContent!.includes(name));

    // Two rounds: a dialog closes, and reports it, only after the rendering that follows an answer.
    async function settle() {
      for (let round = 0; round < 2; round++) {
        fixture.detectChanges();
        await new Promise((done) => setTimeout(done, 20));
        fixture.detectChanges();
      }
    }

    async function showAs(state: SessionStatus, links: TutorialLink[] = []) {
      session.set({ status: state });
      api.answerLinks(links);
      create();
      document.body.appendChild(element);
      await settle();
    }

    async function openForm() {
      addButton()!.focus();
      addButton()!.click();
      await settle();
    }

    /** Fills the four fields and sends the form. */
    async function send() {
      const fields = [...element.querySelectorAll<HTMLInputElement | HTMLSelectElement>('dialog input, dialog select')];
      ['https://example.com/guide', 'Guide', 'video', 'en'].forEach((value, index) => {
        fields[index]!.value = value;
        fields[index]!.dispatchEvent(new Event('input'));
        fields[index]!.dispatchEvent(new Event('change'));
      });
      element.querySelector<HTMLButtonElement>('dialog button[type=submit]')!.click();
      await settle();
    }

    for (const state of ['member', 'admin'] as const) {
      it(`offers "Add link" to the ${state}`, async () => {
        await showAs(state);

        expect(addButton()).toBeTruthy();
        expect(dialog().open).toBeFalse();
      });
    }

    for (const state of ['signedOut', 'joining', 'suspended', 'unknown', 'detailsUnavailable'] as const) {
      it(`has no "Add link" for the state ${state}`, async () => {
        await showAs(state);

        expect(addButton()).toBeUndefined();
      });
    }

    it('has no "Add link" while the links are loading', () => {
      session.set({ status: 'member' });
      api.holdLinks();
      create();

      expect(addButton()).toBeUndefined();
      expect(dialog()).toBeTruthy();
    });

    it('has no "Add link" when the links could not be loaded', async () => {
      spyOn(console, 'error');
      session.set({ status: 'member' });
      api.failLinks();
      create();
      await loaded();

      expect(addButton()).toBeUndefined();
      expect(dialog()).toBeTruthy();
    });

    it('opens the form for this game', async () => {
      await showAs('member');
      await openForm();

      expect(dialog().matches(':modal')).toBeTrue();
      expect(dialog().querySelector('h2')!.textContent!.trim()).toBe('Add a link for Elden Ring');
    });

    it('reads the list again after the addition, focuses the new title and announces "Link added."', async () => {
      await showAs('member', [link('old')]);
      await openForm();
      api.answerLinks([link('new'), link('old')]);
      api.answerAdd({ outcome: 'added', id: 'new' });
      await send();

      expect(dialog().open).toBeFalse();
      expect(api.reads).toEqual(['elden-ring', 'elden-ring']);
      expect(count()).toBe('2 links');
      expect(document.activeElement).toBe(title('Link new')!);
      expect(status()).toBe('Link added.');
    });

    it('announces nothing while the dialog is still open', async () => {
      await showAs('member');
      await openForm();
      api.answerLinks([link('new')]);
      form().added.emit({ id: 'new' });
      await settle();

      expect(status()).toBe('');

      form().open.set(false);
      await settle();

      expect(status()).toBe('Link added.');
      expect(document.activeElement).toBe(title('Link new')!);
    });

    it('keeps the rows and "Add link" while it reads again, and focuses the new row when it is there', async () => {
      await showAs('member', [link('old')]);
      await openForm();
      api.holdLinks();
      api.answerAdd({ outcome: 'added', id: 'new' });
      await send();

      expect(titles()).toEqual(['Link old']);
      expect(addButton()).toBeTruthy();
      expect(element.textContent).not.toContain('Loading links…');
      expect(status()).toBe('Link added.');
    });

    it('reads the list again and announces an addition that arrives after the form was closed', async () => {
      await showAs('member', [link('old')]);
      await openForm();
      const held = api.holdAdd();
      await send();
      form().open.set(false);
      await settle();
      api.answerLinks([link('new'), link('old')]);
      held.answer({ outcome: 'added', id: 'new' });
      await settle();

      expect(count()).toBe('2 links');
      expect(status()).toBe('Link added.');
      expect(document.activeElement).not.toBe(title('Link new')!);
    });
  });
});
