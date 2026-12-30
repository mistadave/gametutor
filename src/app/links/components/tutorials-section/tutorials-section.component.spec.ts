import { Location } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { SessionService, SessionStatus } from '@core/session.service';
import { FakeSessionService } from '@core/session.testing';
import { AddResult, LinksApi, LinksError } from '../../data/links.api';
import { FakeLinksApi, link } from '../../data/links.testing';
import { TutorialLink } from '../../model/link';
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

  it('shows the empty box when the game has no links', async () => {
    await show([]);

    expect(element.querySelector('h3')!.textContent).toBe('No tutorials yet');
    expect(element.textContent).toContain('Nobody has added a link for this game yet.');
    expect(element.querySelector('li')).toBeNull();
    expect(count()).toBe('');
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

  describe('adding a link', () => {
    afterEach(() => element.remove());

    const dialog = () => element.querySelector('dialog')!;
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
  });

  describe('reporting a link', () => {
    afterEach(() => element.remove());

    // Two rounds: a dialog closes, and reports it, only after the rendering that follows an answer.
    async function settle() {
      for (let round = 0; round < 2; round++) {
        fixture.detectChanges();
        await new Promise((done) => setTimeout(done, 20));
        fixture.detectChanges();
      }
    }

    const dialog = () => element.querySelector<HTMLDialogElement>('app-report-link-dialog dialog')!;
    const reportButton = () => element.querySelector<HTMLButtonElement>('[data-report="a"]');
    const reason = () => dialog().querySelector('select')!;
    const note = () => dialog().querySelector('textarea')!;
    const status = () => element.querySelector('[role="status"].visually-hidden')!.textContent!.trim();

    async function open() {
      session.set({ status: 'member', userId: 'reader' });
      api.answerLinks([link('a')]);
      create();
      document.body.appendChild(element);
      await settle();
      reportButton()!.focus();
      reportButton()!.click();
      await settle();
    }

    async function send() {
      dialog().querySelector<HTMLButtonElement>('button[type=submit]')!.click();
      await settle();
    }

    async function fill() {
      reason().value = 'spam';
      reason().dispatchEvent(new Event('change'));
      note().value = 'Only ads';
      note().dispatchEvent(new Event('input'));
      await settle();
    }

    it('asks for a reason, keeps the input after a failure, then closes and announces the receipt', async () => {
      await open();
      expect(reportButton()!.textContent).toBe('Report link: Link a');
      expect(document.activeElement).toBe(reason());

      note().focus();
      await send();
      expect(dialog().textContent).toContain('Choose a reason.');
      expect(api.reports).toEqual([]);
      expect(document.activeElement).toBe(reason());

      const failing = api.holdReport();
      await fill();
      await send();
      const submit = dialog().querySelector('button[type=submit]')!;
      expect(submit.textContent!.trim()).toBe('Sending report…');
      expect(submit.getAttribute('aria-disabled')).toBe('true');
      await send();
      failing.fail('unreachable');
      await settle();

      expect(api.reports).toEqual([['a', 'spam', 'Only ads']]);
      expect(dialog().textContent).toContain("Your report couldn't be sent. Try again.");
      expect(reason().value).toBe('spam');
      expect(note().value).toBe('Only ads');

      const sending = api.holdReport();
      await send();
      sending.answer();
      await settle();

      expect(api.reports[1]).toEqual(['a', 'spam', 'Only ads']);
      expect(dialog().open).toBeFalse();
      expect(status()).toBe('Report sent.');
      expect(document.activeElement).toBe(reportButton());
    });

    it('asks for no second try when the link is no longer listed', async () => {
      await open();
      const held = api.holdReport();
      await fill();
      await send();
      api.answerLinks([]);

      held.fail('linkRemoved');
      await settle();

      expect(dialog().textContent).toContain("This link is no longer listed, so it can't be reported.");
      expect(dialog().textContent).not.toContain('Try again');
      expect(reportButton()).toBeNull();
    });

    it('returns the focus to the row action on "Close report form"', async () => {
      await open();

      [...dialog().querySelectorAll('button')].find((b) => b.textContent!.trim() === 'Close report form')!.click();
      await settle();

      expect(dialog().open).toBeFalse();
      expect(api.reports).toEqual([]);
      expect(document.activeElement).toBe(reportButton());
    });

    it('keeps the form and its note when the session is read again and nothing changed', async () => {
      await open();
      await fill();

      session.set({ status: 'member', userId: 'reader' });
      await settle();

      expect(dialog().open).toBeTrue();
      expect(reason().value).toBe('spam');
      expect(note().value).toBe('Only ads');
    });

    it('closes the form of somebody who may no longer report, says so and focuses the heading', async () => {
      await open();
      const held = api.holdReport();
      await fill();
      await send();
      spyOn(session, 'refresh').and.callFake(async () => {
        session.set({ status: 'suspended', userId: 'reader' });
        return session.state();
      });

      held.fail('notAllowed');
      await settle();

      expect(dialog().open).toBeFalse();
      expect(reportButton()).toBeNull();
      expect(status()).toBe('Your report was not sent.');
      expect(document.activeElement).toBe(element.querySelector('h2'));
    });

    it('announces the outcome of a report whose form was closed while sending', async () => {
      await open();
      const sendAndClose = async () => {
        const held = api.holdReport();
        await fill();
        await send();
        [...dialog().querySelectorAll('button')].find((b) => b.textContent!.trim() === 'Close report form')!.click();
        await settle();
        return held;
      };

      (await sendAndClose()).answer();
      await settle();
      expect(status()).toBe('Report sent.');

      reportButton()!.click();
      await settle();
      (await sendAndClose()).fail('unreachable');
      await settle();
      expect(status()).toBe("Your report couldn't be sent.");
      expect(dialog().open).toBeFalse();
    });

    it('offers no report without the right to it, and ignores an answer after the reader is gone', async () => {
      await open();
      const held = api.holdReport();
      await fill();
      await send();

      session.set({ status: 'signedOut' });
      await settle();
      held.answer();
      await settle();

      expect(dialog().open).toBeFalse();
      expect(status()).toBe('');
      expect(reportButton()).toBeNull();
    });
  });

  describe('filters', () => {
    afterEach(() => element.remove());

    const MIXED = [link('video-de'), link('video-en', { language: 'en' }), link('wiki-de', { type: 'wiki' })];
    const ALL = ['Link video-de', 'Link video-en', 'Link wiki-de'];

    const buttons = (within = 'app-filter-group') => [...element.querySelectorAll<HTMLButtonElement>(`${within} button`)];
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

  });

  describe('for those who cannot add a link', () => {
    const line = () => element.querySelector('.access')?.textContent?.trim();
    const target = () => element.querySelector('.access a');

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
  });
});
