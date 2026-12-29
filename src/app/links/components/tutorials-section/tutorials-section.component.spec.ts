import { Location } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';

import { SessionService, SessionStatus } from '@core/session.service';
import { FakeSessionService } from '@core/session.testing';
import { AddResult, LinksApi, LinksError } from '../../data/links.api';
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
        provideRouter([]),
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

  it('keeps focus and confirms an upvote when its row moves', async () => {
    session.set({ status: 'member', userId: 'voter' });
    const save = spyOn(api, 'setLinkVote').and.callThrough();
    await show([link('new', { createdAt: new Date(2026, 0, 2) }), link('old', { voted: false })]);
    document.body.appendChild(element);
    try {
      const button = element.querySelector<HTMLButtonElement>('[data-vote="old"]')!;
      button.focus();
      button.click();
      await loaded();

      expect(save).toHaveBeenCalledOnceWith('old', true);
      expect(titles()).toEqual(['Link old', 'Link new']);
      expect(button.getAttribute('aria-pressed')).toBe('true');
      expect(document.activeElement).toBe(button);
    } finally {
      element.remove();
    }
  });

  it('shows a failed vote without changing the confirmed state', async () => {
    session.set({ status: 'member', userId: 'voter' });
    spyOn(api, 'setLinkVote').and.rejectWith(new LinksError('unreachable'));
    await show([link('a', { voted: false })]);
    const button = element.querySelector<HTMLButtonElement>('[data-vote="a"]')!;
    button.click();
    await loaded();

    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(element.querySelector('[role="alert"]')?.textContent).toContain('try again');
  });

  it('refreshes vote eligibility for a newly signed-in reader', async () => {
    await show([link('a')]);
    expect(element.querySelector('[data-vote]')).toBeNull();

    api.answerLinks([link('a', { voted: false })]);
    session.set({ status: 'member', userId: 'voter' });
    fixture.detectChanges();
    await loaded();

    expect(api.reads).toEqual(['elden-ring', 'elden-ring']);
    expect(element.querySelector('[data-vote]')).not.toBeNull();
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

    const dialogButton = (name: string) =>
      [...dialog().querySelectorAll('button')].find((b) => b.textContent!.trim() === name)!;
    /** Address, title, type, language and tags, as they stand in the form. */
    const fields = () => [...element.querySelectorAll<HTMLInputElement | HTMLSelectElement>('dialog input, dialog select')];
    const FILLED = ['https://example.com/guide', 'Guide', 'video', 'en', ''];

    async function press(name: string) {
      dialogButton(name).click();
      await settle();
    }

    /** Fills the four required fields and sends the form. */
    async function send() {
      fields().forEach((field, index) => {
        field.value = FILLED[index]!;
        field.dispatchEvent(new Event('input'));
        field.dispatchEvent(new Event('change'));
      });
      await press('Add link');
    }

    /** Sends the form and lets the answer arrive after "Adding…" stands on the page. */
    async function sendAndAnswer(result: AddResult) {
      const held = api.holdAdd();
      await send();
      expect(dialogButton('Adding…')).toBeTruthy();
      held.answer(result);
      await settle();
    }

    for (const state of ['member', 'admin'] as const) {
      it(`offers "Add link" to the ${state}`, async () => {
        await showAs(state);

        expect(addButton()).toBeTruthy();
        expect(dialog().open).toBeFalse();
        expect(element.querySelector('.access')).toBeNull();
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

    it('keeps the rows and "Add link" while it reads again', async () => {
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
      expect(document.activeElement).toBe(addButton()!);
    });

    const ways: [string, () => void][] = [
      ['"Close form"', () => dialogButton('Close form').click()],
      ['Escape', () => dialog().requestClose()],
    ];

    for (const [name, close] of ways) {
      it(`closes on ${name}, gives the focus back to "Add link" and keeps what was typed`, async () => {
        await showAs('member');
        await openForm();
        expect(document.activeElement).toBe(fields()[0]!);
        fields()[0]!.value = 'https://example.com/half';
        fields()[0]!.dispatchEvent(new Event('input'));

        close();
        await settle();

        expect(dialog().open).toBeFalse();
        expect(document.activeElement).toBe(addButton()!);

        await openForm();
        expect(fields()[0]!.value).toBe('https://example.com/half');
      });
    }

    const listed: AddResult = { outcome: 'listed', id: 'old', title: 'Link old' };

    it('leads to the listed link on "Show the link", without reading again', async () => {
      await showAs('member', [link('other'), link('old')]);
      await openForm();
      await sendAndAnswer(listed);

      await press('Show the link');

      expect(dialog().open).toBeFalse();
      expect(document.activeElement).toBe(title('Link old')!);
      expect(api.reads).toEqual(['elden-ring']);
      expect(status()).toBe('');
      await openForm();
      expect(fields().map((field) => field.value)).toEqual(FILLED);
    });

    it('reads the list again for a listed link that has no row yet, and then focuses it', async () => {
      await showAs('member', [link('other')]);
      await openForm();
      await sendAndAnswer(listed);
      let arrive!: (links: TutorialLink[]) => void;
      spyOn(api, 'gameLinks').and.returnValue(new Promise((done) => (arrive = done)));

      await press('Show the link');
      expect(api.gameLinks).toHaveBeenCalledTimes(1);

      arrive([link('other'), link('old')]);
      await settle();

      expect(document.activeElement).toBe(title('Link old')!);
    });

    it('focuses the heading when the listed link is gone after reading again', async () => {
      await showAs('member', [link('other')]);
      await openForm();
      await sendAndAnswer(listed);

      await press('Show the link');

      expect(api.reads).toEqual(['elden-ring', 'elden-ring']);
      expect(document.activeElement).toBe(element.querySelector('h2:not(dialog h2)'));
    });

    it('focuses the heading when reading again for the listed link fails', async () => {
      spyOn(console, 'error');
      await showAs('member');
      await openForm();
      await sendAndAnswer(listed);
      api.failLinks();

      await press('Show the link');

      expect(element.textContent).toContain("Links can't be loaded");
      expect(document.activeElement).toBe(element.querySelector('h2:not(dialog h2)'));
    });

    for (const closedMeanwhile of [false, true]) {
      const when = closedMeanwhile ? ', also after "Close form"' : '';
      it(`closes the form and focuses the heading when the right to add is gone${when}`, async () => {
        await showAs('member');
        await openForm();
        const held = api.holdAdd();
        await send();
        expect(dialogButton('Adding…')).toBeTruthy();
        if (closedMeanwhile) await press('Close form');
        spyOn(session, 'refresh').and.callFake(async () => {
          session.set({ status: 'suspended' });
          return session.state();
        });

        held.fail('notAllowed');
        await settle();

        expect(dialog().open).toBeFalse();
        expect(addButton()).toBeUndefined();
        expect(document.activeElement).toBe(element.querySelector('h2:not(dialog h2)'));
      });
    }
    describe('with filters in the address', () => {
      const address = () => TestBed.inject(Router).url;
      const article = (id: string) => link(id, { type: 'article', language: 'en' });

      async function showAt(url: string, links: TutorialLink[]) {
        await TestBed.inject(Router).navigateByUrl(url);
        await showAs('member', links);
      }

      async function add(links: TutorialLink[]) {
        await openForm();
        api.answerLinks(links);
        api.answerAdd({ outcome: 'added', id: 'new' });
        await send();
        await settle();
      }

      it('clears the filters that would hide the new link, keeps the history state and focuses its title', async () => {
        await showAt('/?type=video', [link('old')]);
        spyOn(TestBed.inject(Location), 'getState').and.returnValue({ fromCatalogue: true });
        const navigate = spyOn(TestBed.inject(Router), 'navigate').and.callThrough();

        await add([article('new'), link('old')]);

        expect(address()).toBe('/');
        expect(titles()).toEqual(['Link new', 'Link old']);
        expect(document.activeElement).toBe(title('Link new')!);
        expect(status()).toBe('Link added.');
        expect(navigate.calls.mostRecent().args[1]!.state).toEqual({ fromCatalogue: true });
      });

      it('leaves the filters that the new link matches', async () => {
        await showAt('/?type=article&language=en', [article('old')]);

        await add([article('new'), article('old')]);

        expect(address()).toBe('/?type=article&language=en');
        expect(document.activeElement).toBe(title('Link new')!);
      });

      it('clears them for an addition that arrives after the form was closed, and leaves the focus', async () => {
        await showAt('/?type=video', [link('old')]);
        await openForm();
        const held = api.holdAdd();
        await send();
        form().open.set(false);
        await settle();
        api.answerLinks([article('new'), link('old')]);

        held.answer({ outcome: 'added', id: 'new' });
        await settle();

        expect(address()).toBe('/');
        expect(titles()).toEqual(['Link new', 'Link old']);
        expect(document.activeElement).toBe(addButton()!);
        expect(status()).toBe('Link added.');
      });

      for (const read of [true, false]) {
        const which = read ? 'that the list has' : 'that has to be read first';
        it(`clears them on "Show the link" for a hidden link ${which}`, async () => {
          await showAt('/?language=en', read ? [article('other'), link('old')] : [article('other')]);
          await openForm();
          await sendAndAnswer(listed);
          api.answerLinks([article('other'), link('old')]);

          await press('Show the link');
          await settle();

          expect(address()).toBe('/');
          expect(document.activeElement).toBe(title('Link old')!);
          expect(api.reads.length).toBe(read ? 1 : 2);
        });
      }
    });

  });

  describe('the admin and removed links', () => {
    afterEach(() => element.remove());

    const gone = (id: string, part: Partial<TutorialLink> = {}) =>
      link(id, { removedAt: new Date(2026, 0, 2), removalReason: 'Off topic', ...part });

    // Two rounds: a dialog closes, and reports it, only after the rendering that follows an answer.
    async function settle() {
      for (let round = 0; round < 2; round++) {
        fixture.detectChanges();
        await new Promise((done) => setTimeout(done, 20));
        fixture.detectChanges();
      }
    }

    async function showAs(state: SessionStatus, links: TutorialLink[]) {
      session.set({ status: state });
      api.answerLinks(links);
      create();
      document.body.appendChild(element);
      await settle();
    }

    const dialog = () => element.querySelector<HTMLDialogElement>('app-remove-link-dialog dialog')!;
    const removedSection = () => element.querySelector<HTMLElement>('section[aria-labelledby="removed-heading"]');
    const removedTitles = () =>
      [...(removedSection()?.querySelectorAll('li h3 a') ?? [])].map((a) => a.firstChild!.textContent);
    const listTitles = () =>
      [...element.querySelectorAll('section[aria-labelledby="tutorials-heading"] li h3 a')].map(
        (a) => a.firstChild!.textContent,
      );
    const status = () => element.querySelector('[role="status"].visually-hidden')!.textContent!.trim();
    const heading = () => element.querySelector('h2');
    const rowButtons = (name: string) =>
      [...element.querySelectorAll<HTMLButtonElement>('li button')].filter((b) =>
        b.textContent!.trim().startsWith(`${name}:`),
      );
    const rowButton = (name: string, id: string) =>
      rowButtons(name).find((b) => b.textContent!.trim() === `${name}: Link ${id}`)!;
    const dialogButton = (name: string) =>
      [...dialog().querySelectorAll('button')].find((b) => b.textContent!.trim() === name)!;

    async function press(target: HTMLButtonElement) {
      target.focus();
      target.click();
      await settle();
    }

    async function giveReason() {
      const field = dialog().querySelector('input')!;
      field.value = 'Off topic';
      field.dispatchEvent(new Event('input'));
      await settle();
      await press(dialogButton('Remove link'));
    }

    it('offers "Remove link" with the title in every visible row of the admin', async () => {
      await showAs('admin', [link('a'), gone('x'), link('b')]);

      expect(rowButtons('Remove link').map((b) => b.textContent!.trim())).toEqual([
        'Remove link: Link a',
        'Remove link: Link b',
      ]);
      expect(rowButtons('Remove link')[0]!.querySelector('.visually-hidden')!.textContent).toBe(': Link a');
    });

    for (const state of ['member', 'signedOut', 'suspended', 'unknown'] as const) {
      it(`offers no removal and shows no removed link for the state ${state}`, async () => {
        await showAs(state, [link('a'), gone('x')]);

        expect(rowButtons('Remove link')).toEqual([]);
        expect(removedSection()).toBeNull();
        expect(element.textContent).not.toContain('Link x');
        expect(element.textContent).not.toContain('Off topic');
      });
    }

    it('lists the removed links under their own heading, with date and reason, whatever the filters say', async () => {
      await TestBed.inject(Router).navigateByUrl('/?type=wiki');
      await showAs('admin', [link('a'), gone('x'), gone('y', { pseudonym: null })]);

      expect(removedSection()!.querySelector('h2')!.textContent).toBe('Removed links');
      expect(removedTitles()).toEqual(['Link x', 'Link y']);
      const rows = [...removedSection()!.querySelectorAll('li')];
      expect(rows[0]!.querySelector('app-notice p')!.textContent!.trim()).toBe(
        'Removed on 2 Jan 2026. Reason: Off topic',
      );
      expect(rows[1]!.querySelector('.byline')!.textContent).toContain('former member');
    });

    it('leaves the section out when nothing is removed, and while the links load', async () => {
      await showAs('admin', [link('a')]);
      expect(removedSection()).toBeNull();

      api.holdLinks();
      fixture.componentRef.setInput('slug', 'other');
      await settle();

      expect(removedSection()).toBeNull();
      expect(element.textContent).toContain('Loading links…');
    });

    it('moves a removed link under "Removed links", announces it and focuses the heading', async () => {
      await showAs('admin', [link('a'), link('b')]);
      await press(rowButton('Remove link', 'a'));
      expect(dialog().matches(':modal')).toBeTrue();
      expect(dialog().textContent).toContain('"Link a" disappears for visitors.');
      api.answerLinks([gone('a'), link('b')]);

      await giveReason();

      expect(api.removals).toEqual([['a', 'Off topic']]);
      expect(dialog().open).toBeFalse();
      expect(listTitles()).toEqual(['Link b']);
      expect(removedTitles()).toEqual(['Link a']);
      expect(count()).toBe('1 link');
      expect(status()).toBe('"Link a" removed.');
      expect(document.activeElement).toBe(heading());
    });

    it('changes nothing with "Keep link" and gives the focus back to the button', async () => {
      await showAs('admin', [link('a')]);
      await press(rowButton('Remove link', 'a'));

      await press(dialogButton('Keep link'));

      expect(dialog().open).toBeFalse();
      expect(api.removals).toEqual([]);
      expect(api.reads).toEqual(['elden-ring']);
      expect(document.activeElement).toBe(rowButton('Remove link', 'a'));
    });

    it('announces a removal that arrives after the question was closed, and keeps the focus on the page', async () => {
      await showAs('admin', [link('a')]);
      await press(rowButton('Remove link', 'a'));
      const held = api.holdRemove();
      await giveReason();
      await press(dialogButton('Keep link'));
      expect(document.activeElement).toBe(rowButton('Remove link', 'a'));
      api.answerLinks([gone('a')]);

      held.answer();
      await settle();

      expect(removedTitles()).toEqual(['Link a']);
      expect(status()).toBe('"Link a" removed.');
      expect(document.activeElement).toBe(heading());
    });

    it('reads the list again when the link is removed or deleted already, and then focuses the heading', async () => {
      await showAs('admin', [link('a'), link('b')]);
      await press(rowButton('Remove link', 'a'));
      const held = api.holdRemove();
      await giveReason();
      api.answerLinks([link('b')]);

      held.fail('noSuchLink');
      await settle();

      expect(api.reads).toEqual(['elden-ring', 'elden-ring']);
      expect(dialog().open).toBeTrue();
      expect(listTitles()).toEqual(['Link b']);

      await press(dialogButton('Keep link'));

      expect(document.activeElement).toBe(heading());
    });

    it('keeps the focus on the button of the open question when an earlier removal is refused late', async () => {
      await showAs('admin', [link('a'), link('b')]);
      await press(rowButton('Remove link', 'a'));
      const held = api.holdRemove();
      await giveReason();
      await press(dialogButton('Keep link'));
      await press(rowButton('Remove link', 'b'));
      api.answerLinks([link('b')]);

      held.fail('noSuchLink');
      await settle();
      await press(dialogButton('Keep link'));

      expect(document.activeElement).toBe(rowButton('Remove link', 'b'));
    });

    it('takes the buttons away from somebody who is no longer the admin', async () => {
      await showAs('admin', [link('a')]);
      await press(rowButton('Remove link', 'a'));
      const held = api.holdRemove();
      await giveReason();
      spyOn(session, 'refresh').and.callFake(async () => {
        session.set({ status: 'member' });
        return session.state();
      });

      held.fail('notAllowed');
      await settle();

      expect(session.refresh).toHaveBeenCalledTimes(1);
      expect(dialog().open).toBeFalse();
      expect(rowButtons('Remove link')).toEqual([]);
      expect(document.activeElement).toBe(heading());
    });

    const title = (name: string) =>
      [...element.querySelectorAll('li h3')].find((h) => h.textContent!.includes(name))!;
    const FAILED = "That didn't work. The server is not responding. Check your connection and try again.";
    /** The row of a removed link. */
    const removedRow = (id: string) =>
      [...removedSection()!.querySelectorAll('li')].find((li) => li.textContent!.includes(`Link ${id}`))!;
    const rowAlert = (id: string) => removedRow(id).querySelector('[role="alert"]')?.textContent?.trim();

    it('offers "Restore link" with the title in every removed row', async () => {
      await showAs('admin', [link('a'), gone('x'), gone('y')]);

      expect(rowButtons('Restore link').map((b) => b.textContent!.trim())).toEqual([
        'Restore link: Link x',
        'Restore link: Link y',
      ]);
      expect(rowButtons('Restore link')[0]!.querySelector('.visually-hidden')!.textContent).toBe(': Link x');
    });

    it('restores at once: the row is back by its date, announced and focused, and the empty section goes', async () => {
      await showAs('admin', [link('new'), gone('x'), link('old')]);
      const held = api.holdRestore();

      await press(rowButton('Restore link', 'x'));

      expect(element.querySelector('app-remove-link-dialog dialog[open]')).toBeNull();
      const pending = rowButtons('Restoring…')[0]!;
      expect(pending.getAttribute('aria-disabled')).toBe('true');
      await press(pending);
      expect(api.restorations).toEqual(['x']);
      expect(listTitles()).toEqual(['Link new', 'Link old']);

      held[0]!.answer();
      await settle();

      expect(listTitles()).toEqual(['Link new', 'Link x', 'Link old']);
      expect(removedSection()).toBeNull();
      expect(count()).toBe('3 links');
      expect(status()).toBe('"Link x" restored.');
      expect(document.activeElement).toBe(title('Link x'));
      expect(element.textContent).not.toContain('Off topic');
    });

    it('clears the filters that would hide the restored link', async () => {
      await TestBed.inject(Router).navigateByUrl('/?type=wiki');
      await showAs('admin', [link('a', { type: 'wiki' }), gone('x')]);

      await press(rowButton('Restore link', 'x'));
      await settle();

      expect(TestBed.inject(Router).url).toBe('/');
      expect(listTitles()).toEqual(['Link a', 'Link x']);
      expect(document.activeElement).toBe(title('Link x'));
    });

    it('keeps each result in its own row when two restorations wait at once', async () => {
      await showAs('admin', [gone('x'), gone('y'), gone('z')]);
      const held = api.holdRestore();

      await press(rowButton('Restore link', 'x'));
      await press(rowButton('Restore link', 'y'));

      expect(rowButtons('Restoring…').map((b) => b.textContent!.trim())).toEqual([
        'Restoring…: Link x',
        'Restoring…: Link y',
      ]);
      expect(rowButton('Restore link', 'z').getAttribute('aria-disabled')).toBeNull();
      held[1]!.fail('unreachable');
      await settle();

      expect(rowAlert('y')).toBe(FAILED);
      expect(rowAlert('x')).toBeUndefined();
      expect(rowButtons('Restoring…').map((b) => b.textContent!.trim())).toEqual(['Restoring…: Link x']);

      held[0]!.answer();
      await settle();

      expect(listTitles()).toEqual(['Link x']);
      expect(removedTitles()).toEqual(['Link y', 'Link z']);
      expect(rowAlert('y')).toBe(FAILED);
      expect(document.activeElement).toBe(title('Link x'));
    });

    it('shows a failure in the row, changes nothing and takes a second try', async () => {
      await showAs('admin', [gone('x')]);
      const held = api.holdRestore();
      await press(rowButton('Restore link', 'x'));

      held[0]!.fail('unreachable');
      await settle();

      expect(rowAlert('x')).toBe(FAILED);
      expect(removedTitles()).toEqual(['Link x']);
      expect(listTitles()).toEqual([]);
      expect(status()).toBe('');

      api.answerRestore();
      await press(rowButton('Restore link', 'x'));

      expect(listTitles()).toEqual(['Link x']);
      expect(removedSection()).toBeNull();
    });

    it('reads the list again and focuses the heading when the link is no longer removed', async () => {
      await showAs('admin', [gone('x')]);
      const held = api.holdRestore();
      await press(rowButton('Restore link', 'x'));
      api.answerLinks([link('x')]);

      held[0]!.fail('noSuchLink');
      await settle();

      expect(api.reads).toEqual(['elden-ring', 'elden-ring']);
      expect(listTitles()).toEqual(['Link x']);
      expect(removedSection()).toBeNull();
      expect(document.activeElement).toBe(heading());
    });

    it('drops the removed links of somebody whom the database no longer takes for the admin', async () => {
      await showAs('admin', [gone('x')]);
      const held = api.holdRestore();
      await press(rowButton('Restore link', 'x'));
      spyOn(session, 'refresh').and.callFake(async () => {
        session.set({ status: 'member' });
        return session.state();
      });

      held[0]!.fail('notAllowed');
      await settle();

      expect(session.refresh).toHaveBeenCalledTimes(1);
      expect(removedSection()).toBeNull();
      expect(document.activeElement).toBe(heading());
    });

    it('drops title and reason of every removed link at once when the admin signs out, before any request', async () => {
      await showAs('admin', [link('a'), link('b')]);
      await press(rowButton('Remove link', 'a'));
      api.answerLinks([gone('a'), link('b')]);
      await giveReason();
      expect(status()).toBe('"Link a" removed.');

      session.set({ status: 'signedOut' });
      fixture.detectChanges();

      expect(removedSection()).toBeNull();
      expect(element.textContent).not.toContain('Link a');
      expect(element.textContent).not.toContain('Off topic');
      expect(api.reads.length).toBe(2);
    });

    it('reads the links once more, without the loading box, when the state becomes admin', async () => {
      await showAs('unknown', [link('a')]);
      let arrive!: (links: TutorialLink[]) => void;
      spyOn(api, 'gameLinks').and.returnValue(new Promise((done) => (arrive = done)));

      session.set({ status: 'admin' });
      await settle();

      expect(api.gameLinks).toHaveBeenCalledTimes(1);
      expect(element.textContent).not.toContain('Loading links…');
      expect(listTitles()).toEqual(['Link a']);

      arrive([link('a'), gone('x')]);
      await settle();

      expect(removedTitles()).toEqual(['Link x']);
    });

    for (const read of [true, false]) {
      const which = read ? 'that the list has' : 'that has to be read first';
      it(`leads the admin to a removed link ${which} on "Show the link", whatever the filters say`, async () => {
        await TestBed.inject(Router).navigateByUrl('/?type=wiki');
        await showAs('admin', read ? [gone('x')] : []);
        api.answerLinks([gone('x')]);
        const form: LinkFormDialogComponent = fixture.debugElement.query(
          By.directive(LinkFormDialogComponent),
        ).componentInstance;

        // What the form reports after it has closed.
        form.shown.emit('x');
        await settle();

        expect(document.activeElement).toBe(title('Link x'));
        expect(TestBed.inject(Router).url).toBe('/?type=wiki');
        expect(api.reads.length).toBe(read ? 1 : 2);
      });
    }
  });

  describe('filters', () => {
    afterEach(() => element.remove());

    const MIXED = [link('video-de'), link('video-en', { language: 'en' }), link('wiki-de', { type: 'wiki' })];
    const ALL = ['Link video-de', 'Link video-en', 'Link wiki-de'];

    const buttons = (within = 'app-filter-group') => [...element.querySelectorAll<HTMLButtonElement>(`${within} button`)];
    const groups = () =>
      [...element.querySelectorAll('app-filter-group')].map((group) => [
        group.querySelector('.label')!.textContent,
        ...[...group.querySelectorAll('button')].map((b) => b.textContent!.trim()),
      ]);
    const button = (name: string) => buttons().find((b) => b.textContent!.trim() === name);
    const pressed = () =>
      buttons()
        .filter((b) => b.getAttribute('aria-pressed') === 'true')
        .map((b) => b.textContent!.trim());
    const clearButtons = () => buttons('section').filter((b) => b.textContent!.trim() === 'Clear filters');
    const address = () => TestBed.inject(Router).url;
    const heading = () => element.querySelector('h2');

    async function settle() {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    }

    async function showAt(url: string, links: TutorialLink[] = MIXED) {
      await TestBed.inject(Router).navigateByUrl(url);
      api.answerLinks(links);
      create();
      document.body.appendChild(element);
      await settle();
    }

    async function press(target: HTMLButtonElement) {
      target.focus();
      target.click();
      await settle();
    }

    it('offers the types and the languages of the links, none pressed', async () => {
      await showAt('/');

      expect(groups()).toEqual([
        ['Type', 'Video', 'Wiki'],
        ['Language', 'German', 'English'],
      ]);
      expect(pressed()).toEqual([]);
      expect(count()).toBe('3 links');
      expect(clearButtons()).toEqual([]);
    });

    it('narrows the list on "Video", writes the address, and takes both back on the second press', async () => {
      await showAt('/');

      await press(button('Video')!);

      expect(titles()).toEqual(['Link video-de', 'Link video-en']);
      expect(pressed()).toEqual(['Video']);
      expect(address()).toBe('/?type=video');
      expect(count()).toBe('2 of 3 links');
      expect(clearButtons().length).toBe(1);

      await press(button('Video')!);

      expect(titles()).toEqual(ALL);
      expect(pressed()).toEqual([]);
      expect(address()).toBe('/');
      expect(count()).toBe('3 links');
      expect(clearButtons()).toEqual([]);
    });

    it('takes several values of one group as "or" and the two groups as "and"', async () => {
      await showAt('/');

      await press(button('German')!);
      await press(button('Wiki')!);

      expect(titles()).toEqual(['Link wiki-de']);
      expect(address()).toBe('/?type=wiki&language=de');
      expect(count()).toBe('1 of 3 links');

      await press(button('Video')!);

      expect(titles()).toEqual(['Link video-de', 'Link wiki-de']);
      expect(address()).toBe('/?type=video&type=wiki&language=de');
    });

    it('writes the address without a history entry and without scrolling, and leaves the focus', async () => {
      await showAt('/');
      const navigate = spyOn(TestBed.inject(Router), 'navigate').and.callThrough();

      await press(button('Video')!);

      expect(navigate).toHaveBeenCalledOnceWith([], jasmine.objectContaining({ replaceUrl: true, scroll: 'manual' }));
      expect(document.activeElement).toBe(button('Video')!);
    });

    it('takes every filter back on "Clear filters" and focuses the heading', async () => {
      await showAt('/?type=video&language=en');

      await press(clearButtons()[0]!);

      expect(titles()).toEqual(ALL);
      expect(address()).toBe('/');
      expect(document.activeElement).toBe(heading());
    });

    it('says "No links found" with its own "Clear filters" when nothing matches', async () => {
      await showAt('/?type=wiki&language=en');

      expect(count()).toBe('0 of 3 links');
      expect(element.querySelector('li')).toBeNull();
      expect(element.querySelector('app-status-message h3')!.textContent).toBe('No links found');
      expect(element.querySelector('app-status-message p')!.textContent).toBe('No link matches your filters.');
      expect(clearButtons().length).toBe(2);
      const inBox = buttons('app-status-message')[0]!;
      expect(inBox.hasAttribute('appbutton') && !inBox.hasAttribute('variant')).toBeTrue();

      await press(inBox);

      expect(titles()).toEqual(ALL);
      expect(document.activeElement).toBe(heading());
    });

    it('has no groups and no result line without links, whatever the address says', async () => {
      await showAt('/?type=video', []);

      expect(groups()).toEqual([]);
      expect(count()).toBe('');
      expect(clearButtons()).toEqual([]);
      expect(element.querySelector('h3')!.textContent).toBe('No tutorials yet');
    });

    it('keeps the group whose links all have the same value', async () => {
      await showAt('/', [link('a'), link('b')]);

      expect(groups()).toEqual([
        ['Type', 'Video'],
        ['Language', 'German'],
      ]);
    });

    it('offers and counts visible links only', async () => {
      const gone = link('gone', { type: 'tool', language: 'it', removedAt: new Date(2026, 0, 2) });
      await showAt('/?language=de', [...MIXED, gone]);

      expect(groups()).toEqual([
        ['Type', 'Video', 'Wiki'],
        ['Language', 'German', 'English'],
      ]);
      expect(count()).toBe('2 of 3 links');
    });

    it('shows a value of the address that no link has, and focuses the heading when its release removes it', async () => {
      await showAt('/?type=forum&type=nonsense&language=xx');

      expect(pressed()).toEqual(['Forum']);
      expect(count()).toBe('0 of 3 links');

      await press(button('Forum')!);

      expect(button('Forum')).toBeUndefined();
      expect(titles()).toEqual(ALL);
      expect(document.activeElement).toBe(heading());
    });

    it('shows the filters and the rows of the address when the page opens', async () => {
      await showAt('/?type=wiki&language=de');

      expect(pressed()).toEqual(['Wiki', 'German']);
      expect(titles()).toEqual(['Link wiki-de']);
      expect(count()).toBe('1 of 3 links');
    });

    const histories: [string, object | null, boolean][] = [
      ['opened from a tile', { fromCatalogue: true, navigationId: 2 }, true],
      ['opened otherwise', { navigationId: 1 }, false],
      ['without a history state', null, false],
    ];

    for (const [how, state, passed] of histories) {
      it(`passes on the history state of a page ${how} with every filter change`, async () => {
        await showAt('/?type=video');
        spyOn(TestBed.inject(Location), 'getState').and.returnValue(state);
        const navigate = spyOn(TestBed.inject(Router), 'navigate').and.callThrough();

        await press(button('German')!);
        await press(clearButtons()[0]!);

        expect(navigate.calls.allArgs().map(([, extras]) => extras!.state)).toEqual([
          { fromCatalogue: passed },
          { fromCatalogue: passed },
        ]);
      });
    }

    it('has no filters while the links are loading', () => {
      api.holdLinks();
      create();

      expect(element.textContent).toContain('Loading links…');
      expect(groups()).toEqual([]);
    });

    it('has no filters when the links could not be loaded', async () => {
      spyOn(console, 'error');
      api.failLinks();
      create();
      await loaded();

      expect(groups()).toEqual([]);
      expect(clearButtons()).toEqual([]);
    });
  });

  describe('for those who cannot add a link', () => {
    const line = () => element.querySelector('.access')?.textContent?.trim();
    const target = () => element.querySelector('.access a');
    const empty = () => element.querySelector('app-status-message p')!.textContent;

    async function showAs(state: SessionStatus) {
      session.set({ status: state });
      await show([]);
    }

    const table: { state: SessionStatus; text: string; link?: [string, string] }[] = [
      { state: 'signedOut', text: 'Sign in to add a link.', link: ['Sign in', '/sign-in'] },
      { state: 'joining', text: 'Finish joining to add links.', link: ['Finish joining', '/join'] },
      { state: 'suspended', text: "You can't add links while your account is suspended." },
      {
        state: 'detailsUnavailable',
        text: "Adding links isn't possible because your account can't be loaded. Reload the page to try again.",
      },
    ];

    for (const { state, text, link: expected } of table) {
      it(`says why there is no button for the state ${state}`, async () => {
        await showAs(state);

        expect(line()).toBe(text);
        expect(target() && [target()!.textContent, target()!.getAttribute('href')]).toEqual(expected ?? null);
      });
    }

    it('says nothing while the account state is unknown', async () => {
      await showAs('unknown');

      expect(line()).toBeUndefined();
    });

    it('has no access line while the links are loading', () => {
      api.holdLinks();
      create();

      expect(line()).toBeUndefined();
    });

    it('has no access line when the links could not be loaded', async () => {
      spyOn(console, 'error');
      api.failLinks();
      create();
      await loaded();

      expect(line()).toBeUndefined();
    });

    for (const state of ['member', 'admin'] as const) {
      it(`asks the ${state} for the first link in the empty box`, async () => {
        await showAs(state);

        expect(empty()).toBe('Add the first link for this game.');
      });
    }

    for (const state of ['signedOut', 'joining', 'suspended', 'unknown', 'detailsUnavailable'] as const) {
      it(`says in the empty box that nobody added a link, for the state ${state}`, async () => {
        await showAs(state);

        expect(empty()).toBe('Nobody has added a link for this game yet.');
      });
    }

    it('follows a change of the account state without reading again', async () => {
      session.set({ status: 'unknown' });
      await show([link('a')]);

      session.set({ status: 'signedOut' });
      fixture.detectChanges();
      expect(line()).toBe('Sign in to add a link.');

      session.set({ status: 'member' });
      fixture.detectChanges();

      expect(line()).toBeUndefined();
      expect(element.querySelector('section button')!.textContent!.trim()).toBe('Add link');
      expect(element.textContent).not.toContain('Loading links…');
      expect(titles()).toEqual(['Link a']);
      expect(api.reads).toEqual(['elden-ring']);
    });
  });
});
