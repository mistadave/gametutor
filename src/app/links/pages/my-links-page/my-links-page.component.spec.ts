import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { SessionService } from '@core/session.service';
import { FakeSessionService } from '@core/session.testing';
import { LinksApi } from '../../data/links.api';
import { FakeLinksApi, ownLink } from '../../data/links.testing';
import { MyLinksPageComponent } from './my-links-page.component';

describe('MyLinksPageComponent', () => {
  let api: FakeLinksApi;
  let session: FakeSessionService;
  let fixture: ComponentFixture<MyLinksPageComponent>;
  let element: HTMLElement;

  beforeEach(() => {
    api = new FakeLinksApi();
    session = new FakeSessionService();
    session.set({ status: 'member' });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: LinksApi, useValue: api },
        { provide: SessionService, useValue: session },
      ],
    });
  });

  afterEach(() => element.remove());

  /** The read starts here, so a test tells the fake its answer before. */
  function create() {
    fixture = TestBed.createComponent(MyLinksPageComponent);
    element = fixture.nativeElement;
    document.body.appendChild(element);
    fixture.detectChanges();
  }

  /** Lets the read finish and renders the answer. */
  async function loaded() {
    // A reload after a click starts only with the rendering.
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const heading = () => element.querySelector('h1')!;
  const titles = () => [...element.querySelectorAll('li h2 a')].map((a) => a.firstChild!.textContent);
  const button = (name: string) =>
    [...element.querySelectorAll('button')].find((b) => b.textContent!.trim() === name)!;

  it('has the heading "My links" and the rows in the order of the server', async () => {
    api.answerOwn([ownLink('b'), ownLink('a'), ownLink('c')]);
    create();
    await loaded();

    expect(heading().textContent!.trim()).toBe('My links');
    expect(titles()).toEqual(['Link b', 'Link a', 'Link c']);
    expect(element.querySelector('app-status-message')).toBeNull();
    // No count of the links.
    expect(element.textContent).not.toContain('3 links');
  });

  it('leads to the catalogue when there are no links', async () => {
    create();
    await loaded();

    expect(element.querySelector('h2')!.textContent).toBe('No links yet');
    expect(element.textContent).toContain('Open a game and add your first tutorial link.');
    const browse = element.querySelector('a[href="/games"]')!;
    expect(browse.textContent!.trim()).toBe('Browse games');
    expect(element.querySelector('li')).toBeNull();
  });

  it('shows a failed load as an error, and reads again with the focus on the heading', async () => {
    const logged = spyOn(console, 'error');
    api.failOwn();
    create();
    await loaded();

    const box = element.querySelector('[role="alert"]')!;
    expect(box.querySelector('h2')!.textContent).toBe("Your links can't be loaded");
    expect(box.textContent).toContain('The server is not responding.');
    expect(element.textContent).not.toContain('No links yet');
    expect(logged).toHaveBeenCalled();

    api.answerOwn([ownLink('a')]);
    button('Reload links').click();
    await loaded();

    expect(titles()).toEqual(['Link a']);
    expect(document.activeElement).toBe(heading());
  });

  // Two rounds: a dialog closes only with the rendering after an answer.
  async function settle() {
    for (let round = 0; round < 2; round++) {
      fixture.detectChanges();
      await new Promise((done) => setTimeout(done, 20));
      fixture.detectChanges();
    }
  }

  const form = () => element.querySelector<HTMLDialogElement>('app-link-form-dialog dialog')!;
  const rowButtons = () => [...element.querySelectorAll<HTMLButtonElement>('li .actions button')];
  const rowButton = (name: string) => rowButtons().find((b) => b.textContent!.trim() === name)!;
  const announced = () => element.querySelector('.announcement')!.textContent!.trim();

  async function press(control: HTMLButtonElement) {
    control.focus();
    control.click();
    await settle();
  }

  /** The list with the links "a" and "b", and the form for "b". */
  async function editing() {
    api.answerOwn([ownLink('a'), ownLink('b')]);
    create();
    await loaded();
    await press(rowButton('Edit link: Link b'));
  }

  async function retitle(text: string) {
    const field = form().querySelector('input')!;
    field.value = text;
    field.dispatchEvent(new Event('input'));
    await settle();
  }

  for (const status of ['member', 'admin'] as const) {
    it(`offers "Edit link" and "Delete link" with the title in every row that is not removed, for ${status}`, async () => {
      session.set({ status });
      api.answerOwn([ownLink('a'), ownLink('b', { removedAt: new Date(2026, 1, 1) }), ownLink('c')]);
      create();
      await loaded();

      expect(rowButtons().map((b) => b.textContent!.trim())).toEqual([
        'Edit link: Link a', 'Delete link: Link a', 'Edit link: Link c', 'Delete link: Link c',
      ]);
    });
  }

  for (const status of ['suspended', 'detailsUnavailable'] as const) {
    it(`offers no action for ${status}`, async () => {
      session.set({ status });
      api.answerOwn([ownLink('a')]);
      create();
      await loaded();

      expect(rowButtons()).toEqual([]);
    });
  }

  it('shows the new values in the same place after saving, says so and returns to "Edit link"', async () => {
    await editing();
    expect(form().open).toBeTrue();
    expect(form().querySelector('input')!.value).toBe('Link b');
    await retitle('Better');
    const held = api.holdChange();
    await press(button('Save changes'));
    expect(button('Saving…')).toBeTruthy();
    expect(titles()).toEqual(['Link a', 'Link b']);
    expect(api.ownReads).toBe(1);

    api.answerOwn([ownLink('a'), ownLink('b', { title: 'Better' })]);
    held.answer();
    await settle();

    expect(form().open).toBeFalse();
    expect(titles()).toEqual(['Link a', 'Better']);
    expect(announced()).toBe('Changes saved.');
    expect(element.querySelector('.announcement')!.getAttribute('role')).toBe('status');
    expect(document.activeElement).toBe(rowButton('Edit link: Better'));
  });

  it('closes the form and goes to the heading when the right is gone', async () => {
    await editing();
    spyOn(session, 'refresh').and.callFake(async () => {
      session.set({ status: 'suspended' });
      return session.state();
    });
    api.failChange('notAllowed');
    await press(button('Save changes'));

    expect(form().open).toBeFalse();
    expect(rowButtons()).toEqual([]);
    expect(document.activeElement).toBe(heading());
  });

  describe('deleting', () => {
    const question = () => element.querySelector<HTMLDialogElement>('app-delete-link-dialog dialog')!;
    const inQuestion = (name: string) =>
      [...question().querySelectorAll('button')].find((b) => b.textContent!.trim() === name)!;
    const questionNotice = () => question().querySelector('[role="alert"]')?.textContent?.trim();

    /** The list with the links "a" and "b", and the question about "b". */
    async function asking() {
      api.answerOwn([ownLink('a'), ownLink('b')]);
      create();
      await loaded();
      await press(rowButton('Delete link: Link b'));
    }

    for (const [how, keep] of [
      ['"Keep link"', () => press(inQuestion('Keep link'))],
      ['Escape', async () => { question().close(); await settle(); }],
    ] as const) {
      it(`changes nothing with ${how} and returns to "Delete link"`, async () => {
        await asking();
        await keep();

        expect(question().open).toBeFalse();
        expect(api.deletions).toEqual([]);
        expect(titles()).toEqual(['Link a', 'Link b']);
        expect(announced()).toBe('');
        expect(document.activeElement).toBe(rowButton('Delete link: Link b'));
      });
    }

    it('takes the row away only after the server has confirmed, says so and goes to the heading', async () => {
      await asking();
      const held = api.holdDelete();
      await press(inQuestion('Delete link'));

      expect(inQuestion('Deleting…')).toBeTruthy();
      expect(titles()).toEqual(['Link a', 'Link b']);
      expect(api.ownReads).toBe(1);
      expect(announced()).toBe('');

      api.answerOwn([ownLink('a')]);
      held.answer();
      await settle();

      expect(question().open).toBeFalse();
      expect(titles()).toEqual(['Link a']);
      expect(announced()).toBe('"Link b" deleted.');
      expect(document.activeElement).toBe(heading());
    });

    it('keeps the row without an answer, and a second try works', async () => {
      await asking();
      api.failDelete('unreachable');
      await press(inQuestion('Delete link'));

      expect(questionNotice()).toContain('The server is not responding.');
      expect(titles()).toEqual(['Link a', 'Link b']);
      expect(api.ownReads).toBe(1);

      api.answerDelete();
      api.answerOwn([ownLink('a')]);
      await press(inQuestion('Delete link'));

      expect(titles()).toEqual(['Link a']);
      expect(api.deletions).toEqual(['b', 'b']);
    });
  });
});
