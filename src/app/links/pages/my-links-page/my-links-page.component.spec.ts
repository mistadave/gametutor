import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { SessionService } from '@core/session.service';
import { FakeSessionService } from '@core/session.testing';
import { LinksApi } from '../../data/links.api';
import { FakeLinksApi, ownLink } from '../../data/links.testing';
import { OwnLink } from '../../model/link';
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

  it('names the game of each link, under h2', async () => {
    api.answerOwn([ownLink('a'), ownLink('b', { game: { slug: 'hades', name: 'Hades' } })]);
    create();
    await loaded();

    expect(element.querySelectorAll('li h2').length).toBe(2);
    const games = [...element.querySelectorAll<HTMLAnchorElement>('li a[href^="/games/"]')];
    expect(games.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
      ['Elden Ring', '/games/elden-ring'],
      ['Hades', '/games/hades'],
    ]);
  });

  const NOTHING_TO_CHANGE = "You can't edit or delete links while your account is suspended.";

  it('tells a suspended member above the list why nothing can be changed', async () => {
    session.set({ status: 'suspended' });
    api.answerOwn([ownLink('a')]);
    create();
    await loaded();

    const line = [...element.querySelectorAll('p')].find((p) => p.textContent!.trim() === NOTHING_TO_CHANGE)!;
    expect(line).toBeDefined();
    expect(line.compareDocumentPosition(element.querySelector('ul')!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(titles()).toEqual(['Link a']);
  });

  for (const status of ['member', 'admin', 'detailsUnavailable'] as const) {
    it(`has no line about a suspension for ${status}`, async () => {
      session.set({ status });
      api.answerOwn([ownLink('a')]);
      create();
      await loaded();

      expect(element.textContent).not.toContain('suspended');
    });
  }

  it('says "Loading your links…" while the read has no answer', () => {
    api.holdOwn();
    create();

    expect(element.textContent).toContain('Loading your links…');
    expect(element.textContent).not.toContain('No links yet');
    expect(element.querySelector('li')).toBeNull();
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

  it('asks for the session again when the database refuses the read', async () => {
    spyOn(console, 'error');
    const refresh = spyOn(session, 'refresh').and.callThrough();
    api.failOwn('notAllowed');
    create();
    await loaded();

    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('holds no link any more once the page is left', async () => {
    api.answerOwn([ownLink('a')]);
    create();
    await loaded();
    const left = fixture.componentInstance as unknown as { links: { hasValue: () => boolean } };
    element.remove();
    fixture.destroy();

    expect(left.links.hasValue()).toBeFalse();

    api.holdOwn();
    create();
    expect(titles()).toEqual([]);
    expect(api.ownReads).toBe(2);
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
  const notice = () => form().querySelector('[role="alert"]')?.textContent?.trim();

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

  for (const [how, discard] of [
    ['"Discard changes"', () => press(button('Discard changes'))],
    ['Escape', async () => { form().close(); await settle(); }],
  ] as const) {
    it(`changes nothing with ${how} and returns to "Edit link"`, async () => {
      await editing();
      await retitle('Not saved');
      await discard();

      expect(form().open).toBeFalse();
      expect(api.changes).toEqual([]);
      expect(announced()).toBe('');
      expect(document.activeElement).toBe(rowButton('Edit link: Link b'));
    });
  }

  for (const [problem, after] of [
    ['linkRemoved', [ownLink('a'), ownLink('b', { removedAt: new Date(2026, 1, 1) })]],
    ['noSuchLink', [ownLink('a')]],
  ] as const) {
    for (const reload of ['answered', 'still running'] as const) {
      it(`reads the list again for ${problem} and leaves the focus on the heading, the reload ${reload}`, async () => {
        await editing();
        if (reload === 'answered') api.answerOwn([...after]);
        else api.holdOwn();
        api.failChange(problem);
        await press(button('Save changes'));

        expect(api.ownReads).toBe(2);
        expect(notice()).toContain("This link has been removed or deleted");
        await press(button('Discard changes'));

        expect(document.activeElement).toBe(heading());
        if (reload === 'answered') expect(rowButton('Edit link: Link b')).toBeUndefined();
      });
    }
  }

  it('returns to "Edit link" of the next row after a link that was gone', async () => {
    await editing();
    api.failChange('noSuchLink');
    await press(button('Save changes'));
    await press(button('Discard changes'));
    await press(rowButton('Edit link: Link a'));
    await press(button('Discard changes'));

    expect(document.activeElement).toBe(rowButton('Edit link: Link a'));
  });

  it('keeps the focus on the button of the open form when an earlier change is refused late', async () => {
    await editing();
    const held = api.holdChange();
    await press(button('Save changes'));
    await press(button('Discard changes'));
    await press(rowButton('Edit link: Link a'));
    api.answerOwn([ownLink('a')]);

    held.fail('noSuchLink');
    await settle();
    await press(button('Discard changes'));

    expect(document.activeElement).toBe(rowButton('Edit link: Link a'));
  });

  it('updates the list and says so for an answer that arrives after the form was closed', async () => {
    await editing();
    const held = api.holdChange();
    await press(button('Save changes'));
    await press(button('Discard changes'));
    api.answerOwn([ownLink('a'), ownLink('b', { title: 'Better' })]);

    held.answer();
    await settle();

    expect(titles()).toEqual(['Link a', 'Better']);
    expect(announced()).toBe('Changes saved.');
    expect(document.activeElement).toBe(rowButton('Edit link: Better'));
  });

  it('reads once more after a read that was running when a change was saved', async () => {
    await editing();
    let answer!: (links: OwnLink[]) => void;
    const reads = spyOn(api, 'myLinks').and.returnValue(new Promise((done) => (answer = done)));
    await press(button('Save changes'));
    // The second change is a deletion: no form opens while the list is older than the first.
    await press(rowButton('Delete link: Link a'));
    await press(button('Delete link'));
    expect(reads).toHaveBeenCalledTimes(1);

    reads.and.resolveTo([ownLink('a', { title: 'Better' })]);
    answer([ownLink('a'), ownLink('b')]);
    await settle();

    expect(reads).toHaveBeenCalledTimes(2);
    expect(titles()).toEqual(['Better']);
  });

  it('opens no form on a list that is older than the last save', async () => {
    await editing();
    let answer!: (links: OwnLink[]) => void;
    spyOn(api, 'myLinks').and.returnValue(new Promise((done) => (answer = done)));
    await retitle('Better');
    await press(button('Save changes'));

    // The row still holds the values from before: saving them would undo the change.
    expect(rowButton('Edit link: Link b').getAttribute('aria-disabled')).toBe('true');
    await press(rowButton('Edit link: Link b'));
    expect(form().open).toBeFalse();
    expect(announced()).toBe('Changes saved.');

    answer([ownLink('a'), ownLink('b', { title: 'Better' })]);
    await settle();

    expect(rowButton('Edit link: Better').hasAttribute('aria-disabled')).toBeFalse();
    await press(rowButton('Edit link: Better'));
    expect(form().querySelector('input')!.value).toBe('Better');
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

    it('asks first, with the title of the link and "Keep link" focused', async () => {
      await asking();

      expect(question().open).toBeTrue();
      expect(question().textContent).toContain('"Link b" is deleted for good.');
      expect(document.activeElement).toBe(inQuestion('Keep link'));
      expect(api.deletions).toEqual([]);
    });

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

    it('shows the box "No links yet" after the last one', async () => {
      api.answerOwn([ownLink('a')]);
      create();
      await loaded();
      await press(rowButton('Delete link: Link a'));
      api.answerOwn([]);
      await press(inQuestion('Delete link'));

      expect(element.textContent).toContain('No links yet');
      expect(document.activeElement).toBe(heading());
    });

    it('reads the list again for a link the admin has removed and shows it as removed', async () => {
      await asking();
      api.answerOwn([ownLink('a'), ownLink('b', { removedAt: new Date(2026, 1, 1), removalReason: 'Spam' })]);
      api.failDelete('linkRemoved');
      await press(inQuestion('Delete link'));

      expect(questionNotice()).toBe("The admin has removed this link, so it can't be deleted.");
      expect(api.ownReads).toBe(2);
      expect(element.querySelector('ul')!.textContent).toContain('Reason: Spam');
      expect(rowButton('Delete link: Link b')).toBeUndefined();

      await press(inQuestion('Keep link'));
      expect(document.activeElement).toBe(heading());
    });

    it('reads the list again for a link that is gone', async () => {
      await asking();
      api.answerOwn([ownLink('a')]);
      api.failDelete('noSuchLink');
      await press(inQuestion('Delete link'));

      expect(questionNotice()).toContain('This link has been removed or deleted');
      expect(titles()).toEqual(['Link a']);

      await press(inQuestion('Keep link'));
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

    it('updates the list after the question was closed, and the focus does not go with the row', async () => {
      await asking();
      const held = api.holdDelete();
      await press(inQuestion('Delete link'));
      await press(inQuestion('Close'));
      expect(document.activeElement).toBe(rowButton('Delete link: Link b'));
      api.answerOwn([ownLink('a')]);

      held.answer();
      await settle();

      expect(titles()).toEqual(['Link a']);
      expect(announced()).toBe('"Link b" deleted.');
      expect(document.activeElement).toBe(heading());
    });

    it('keeps the focus on the button of the open question when an earlier deletion is refused late', async () => {
      await asking();
      const held = api.holdDelete();
      await press(inQuestion('Delete link'));
      await press(inQuestion('Close'));
      await press(rowButton('Delete link: Link a'));
      api.answerOwn([ownLink('a')]);

      held.fail('noSuchLink');
      await settle();
      await press(inQuestion('Keep link'));

      expect(document.activeElement).toBe(rowButton('Delete link: Link a'));
    });

    it('leaves the focus on another row when a late answer arrives', async () => {
      await asking();
      const held = api.holdDelete();
      await press(inQuestion('Delete link'));
      await press(inQuestion('Close'));
      rowButton('Edit link: Link a').focus();
      api.answerOwn([ownLink('a')]);

      held.answer();
      await settle();

      expect(document.activeElement).toBe(rowButton('Edit link: Link a'));
    });

    it('shows markup in a title as text, in the question and in the announcement', async () => {
      api.answerOwn([ownLink('a', { title: '<img src="x">' })]);
      create();
      await loaded();
      await press(rowButton('Delete link: <img src="x">'));
      expect(question().textContent).toContain('"<img src="x">" is deleted for good.');

      api.answerOwn([]);
      await press(inQuestion('Delete link'));

      expect(announced()).toBe('"<img src="x">" deleted.');
      expect(element.querySelector('img')).toBeNull();
    });

    it('closes the question and goes to the heading when the right is gone', async () => {
      await asking();
      spyOn(session, 'refresh').and.callFake(async () => {
        session.set({ status: 'suspended' });
        return session.state();
      });
      api.failDelete('notAllowed');
      await press(inQuestion('Delete link'));

      expect(question().open).toBeFalse();
      expect(rowButtons()).toEqual([]);
      expect(document.activeElement).toBe(heading());
    });
  });
});
