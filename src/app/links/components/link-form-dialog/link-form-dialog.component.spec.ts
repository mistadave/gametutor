import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SessionService, SessionStatus } from '@core/session.service';
import { FakeSessionService } from '@core/session.testing';
import { LinksApi, NOT_ANSWERED } from '../../data/links.api';
import { FakeLinksApi, ownLink } from '../../data/links.testing';
import { YoutubeApi } from '../../data/youtube.api';
import { LinkFormDialogComponent } from './link-form-dialog.component';

const ADDRESS = 'https://example.com/guide';
const INVALID = 'Enter a web address that starts with http:// or https://.';
const REMOVED = 'The admin removed this address from this game. Only the admin can restore it.';
const ADDRESS_HINT =
  'Starts with http:// or https://. For a YouTube video or playlist, your browser asks YouTube for the title.';
const VIDEO = 'https://www.youtube.com/watch?v=aB3-_6789xY';
const SHORT = 'https://youtu.be/aB3-_6789xY?si=abc';
const OTHER_VIDEO = 'https://www.youtube.com/watch?v=zZ9-_1234aB';
const PLAYLIST = 'https://www.youtube.com/playlist?list=PLab-_12';
const RUNNING = 'Getting the title from YouTube…';
const FILLED_IN = 'Title filled in from YouTube. You can change it.';
const NO_ANSWER = "YouTube didn't give a title. Type one yourself.";

/** Stands in for YoutubeApi: every request waits until the test answers it. */
class FakeYoutubeApi {
  /** The address of every request, in order, and the signal that ends it. */
  readonly asked: string[] = [];
  readonly signals: AbortSignal[] = [];
  private readonly answers: ((title: string | null) => void)[] = [];

  title(plainAddress: string, superseded: AbortSignal): Promise<string | null> {
    this.asked.push(plainAddress);
    this.signals.push(superseded);
    return new Promise((answer) => this.answers.push(answer));
  }

  answer(title: string | null, request = this.answers.length - 1): void {
    this.answers[request]!(title);
  }
}

describe('LinkFormDialogComponent', () => {
  let fixture: ComponentFixture<LinkFormDialogComponent>;
  let element: HTMLElement;
  let api: FakeLinksApi;
  let session: FakeSessionService;
  let youtube: FakeYoutubeApi;
  /** What the dialog reported, in order, and whether it was closed by then. */
  let reports: string[];
  let added: { id: string }[];
  let closes: number;

  beforeEach(() => {
    api = new FakeLinksApi();
    session = new FakeSessionService();
    session.set({ status: 'member' });
    youtube = new FakeYoutubeApi();
    TestBed.configureTestingModule({
      providers: [
        { provide: LinksApi, useValue: api },
        { provide: SessionService, useValue: session },
        { provide: YoutubeApi, useValue: youtube },
      ],
    });
    fixture = TestBed.createComponent(LinkFormDialogComponent);
    fixture.componentRef.setInput('slug', 'elden-ring');
    fixture.componentRef.setInput('gameName', 'Elden Ring');
    element = fixture.nativeElement;
    document.body.appendChild(element);
    added = [];
    closes = 0;
    reports = [];
    const report = (name: string) => reports.push(`${name}${dialog().open ? ' while open' : ''}`);
    fixture.componentInstance.added.subscribe((entry) => added.push(entry));
    fixture.componentInstance.closed.subscribe(() => {
      closes++;
      report('closed');
    });
    fixture.componentInstance.shown.subscribe((id) => report(`shown ${id}`));
    fixture.componentInstance.rightGone.subscribe(() => report('rightGone'));
    fixture.detectChanges();
  });

  afterEach(() => element.remove());

  const dialog = () => element.querySelector('dialog')!;
  const inputs = () => [...element.querySelectorAll('input')];
  const area = () => element.querySelector('textarea')!;
  const selects = () => [...element.querySelectorAll('select')];
  const address = () => inputs()[0]!;
  const button = (name: string) =>
    [...element.querySelectorAll('button')].find((b) => b.textContent!.trim() === name)!;
  const alert = () => element.querySelector('[role="alert"]')?.textContent?.trim();
  /** The line below the field with this index of `inputs()`, or below the text area. */
  const hint = (field: HTMLElement) => field.closest('app-input-field, app-text-area')!.querySelector('.hint')?.textContent;
  /** The messages at the fields, by the label of the field. */
  const errors = () =>
    Object.fromEntries(
      [...element.querySelectorAll('.error')].map((error) => [
        error.parentElement!.querySelector('label')!.textContent!.trim(),
        error.textContent!.trim(),
      ]),
    );

  // Two rounds: a dialog closes only with the rendering after an answer.
  async function settle() {
    for (let round = 0; round < 2; round++) {
      fixture.detectChanges();
      await new Promise((done) => setTimeout(done, 20));
      fixture.detectChanges();
    }
  }

  async function open() {
    fixture.componentInstance.open.set(true);
    await settle();
  }

  async function press(name: string) {
    button(name).click();
    await settle();
  }

  async function type(index: number, text: string) {
    const field = inputs()[index]!;
    field.value = text;
    field.dispatchEvent(new Event('input'));
    await settle();
  }

  async function write(text: string) {
    area().value = text;
    area().dispatchEvent(new Event('input'));
    await settle();
  }

  async function choose(index: number, value: string) {
    const field = selects()[index]!;
    field.value = value;
    field.dispatchEvent(new Event('change'));
    await settle();
  }

  async function fill() {
    await type(0, ADDRESS);
    await type(1, 'All bosses');
    await choose(0, 'video');
    await choose(1, 'en');
  }

  /** Address, title and tags, type and language, description. */
  const values = () => [...inputs(), ...selects(), area()].map((field) => field.value);
  const FILLED = [ADDRESS, 'All bosses', '', 'video', 'en', ''];
  const EMPTIED = ['', '', '', '', '', ''];

  it('asks for six values, with the name of the game, the hints and nothing chosen', async () => {
    await open();

    expect(dialog().matches(':modal')).toBeTrue();
    expect(element.querySelector('h2')!.textContent!.trim()).toBe('Add a link for Elden Ring');
    expect([...element.querySelectorAll('label')].map((l) => l.textContent!.trim())).toEqual([
      'Address',
      'Title',
      'Type',
      'Language',
      'Tags (optional)',
      'Description (optional)',
    ]);
    expect(values()).toEqual(EMPTIED);
    expect([...selects()[0]!.options].map((o) => o.textContent!.trim())).toEqual([
      'Choose a type', 'Video', 'Article', 'Wiki', 'Forum', 'Tool', 'Other',
    ]);
    expect([...selects()[1]!.options].map((o) => o.textContent!.trim())).toEqual([
      'Choose a language', 'German', 'English', 'French', 'Italian', 'Other',
    ]);
    expect(address().type).toBe('url');
    expect(address().hasAttribute('maxlength')).toBeFalse();
    expect(hint(address())).toBe(ADDRESS_HINT);
    expect(inputs()[1]!.maxLength).toBe(150);
    expect(hint(inputs()[2]!)).toBe('Up to 5, separated by commas, for example: boss, build');
    expect(area().rows).toBe(4);
    expect(area().maxLength).toBe(500);
    const required = [inputs()[0]!, inputs()[1]!, ...selects()];
    expect(required.every((f) => f.getAttribute('aria-required') === 'true')).toBeTrue();
    expect([inputs()[2]!, area()].some((f) => f.hasAttribute('aria-required'))).toBeFalse();
    expect(document.activeElement).toBe(address());
  });

  it('counts the characters of the description while it is typed', async () => {
    await open();
    expect(hint(area())).toBe('0 of 500 characters. Plain text only.');

    await write('Best start\n!');

    expect(hint(area())).toBe('12 of 500 characters. Plain text only.');
  });

  it('names all four missing values at once, focuses "Address" and sends nothing', async () => {
    await open();
    inputs()[1]!.focus();
    await press('Add link');

    expect(errors()).toEqual({
      Address: 'Enter the address of the link.',
      Title: 'Enter a title.',
      Type: 'Choose a type.',
      Language: 'Choose a language.',
    });
    expect(document.activeElement).toBe(address());
    expect(api.sent).toEqual([]);
  });

  it('takes a title of spaces only for no title', async () => {
    await open();
    await fill();
    await type(1, '   ');
    await press('Add link');

    expect(errors()).toEqual({ Title: 'Enter a title.' });
    expect(api.sent).toEqual([]);
  });

  const local: [string, string][] = [
    ['ftp://example.com', INVALID],
    ['https://kim@example.com', INVALID],
    [`https://example.com/${'a'.repeat(2000)}`, 'Use an address of at most 2000 characters.'],
  ];

  for (const [text, message] of local) {
    it(`refuses "${text.slice(0, 30)}" at the address field and sends nothing`, async () => {
      await open();
      await fill();
      await type(0, text);
      await press('Add link');

      expect(errors()).toEqual({ Address: message });
      expect(document.activeElement).toBe(address());
      expect(api.sent).toEqual([]);
    });
  }

  it('takes 5 different tags of 30 characters', async () => {
    const tags = ['a', 'b', 'c', 'd', 'e'].map((letter) => letter.repeat(30));
    await open();
    await fill();
    await type(2, `${tags.join(', ')}, ${tags[0]!.toUpperCase()},`);
    await press('Add link');

    expect(errors()).toEqual({});
    expect(api.sent.map((sent) => sent.tags)).toEqual([tags]);
  });

  const tagProblems: [string, string][] = [
    ['one,two,three,four,five,six', 'Use at most 5 tags.'],
    [`boss, ${'a'.repeat(31)}`, 'Each tag can have at most 30 characters.'],
  ];

  for (const [text, message] of tagProblems) {
    it(`says "${message}" at the tags, focuses them and sends nothing`, async () => {
      await open();
      await fill();
      await type(2, text);
      await press('Add link');

      expect(errors()).toEqual({ 'Tags (optional)': message });
      expect(document.activeElement).toBe(inputs()[2]!);
      expect(api.sent).toEqual([]);
    });
  }

  it('sends tags and description cleaned', async () => {
    await open();
    await fill();
    await type(2, ' Boss, BOSS,  boss  fight ,, ');
    await write('  All of them.\nIn order.  \n');
    await press('Add link');

    expect(api.sent[0]!.tags).toEqual(['boss', 'boss fight']);
    expect(api.sent[0]!.description).toBe('All of them.\nIn order.');
  });

  it('sends the values for the game, with tags and description empty when left out', async () => {
    await open();
    await fill();
    await press('Add link');

    expect(api.sent).toEqual([
      { slug: 'elden-ring', url: ADDRESS, title: 'All bosses', type: 'video', language: 'en', tags: [], description: '' },
    ]);
  });

  it('sends the address as it was checked, also without a byte order mark that the database would keep', async () => {
    api.answerAdd({ outcome: 'listed', id: 'link-1', title: 'Boss guide' });
    await open();
    await fill();
    await type(0, `${ADDRESS}\uFEFF`);
    await press('Add link');

    expect(api.sent.map((sent) => sent.url)).toEqual([ADDRESS]);
    // The answer is still about what the field holds.
    expect(errors()).toEqual({ Address: 'This address is already listed for this game as "Boss guide".' });
  });

  it('shows "Adding…" and sends nothing on a second press', async () => {
    api.holdAdd();
    await open();
    await fill();
    await press('Add link');

    expect(button('Adding…').getAttribute('aria-disabled')).toBe('true');
    await press('Adding…');
    expect(api.sent.length).toBe(1);
  });

  it('closes after the link was added, reports its id and empties the fields', async () => {
    const held = api.holdAdd();
    await open();
    await fill();
    await press('Add link');

    held.answer({ outcome: 'added', id: 'link-9' });
    await settle();

    expect(added).toEqual([{ id: 'link-9' }]);
    expect(dialog().open).toBeFalse();
    expect(closes).toBe(1);

    await open();
    expect(values()).toEqual(EMPTIED);
    expect(errors()).toEqual({});
    expect(button('Add link').hasAttribute('aria-disabled')).toBeFalse();
  });

  for (const [when, meanwhile] of [
    ['while "Adding…" is shown', async () => undefined],
    ['after closing and opening again', async () => {
      await press('Close form');
      await open();
    }],
  ] as const) {
    it(`keeps what was typed ${when} when the answer "added" comes late`, async () => {
      const held = api.holdAdd();
      await open();
      await fill();
      await press('Add link');
      await meanwhile();
      await type(0, `${ADDRESS}-2`);
      await type(1, 'The map');

      held.answer({ outcome: 'added', id: 'link-9' });
      await settle();

      expect(dialog().open).toBeTrue();
      expect(values()).toEqual([`${ADDRESS}-2`, 'The map', '', 'video', 'en', '']);
      expect(added).toEqual([{ id: 'link-9' }]);
      expect(button('Add link').hasAttribute('aria-disabled')).toBeFalse();
    });
  }

  /** Sends the filled form and lets the answer arrive after "Adding…" stands on the page. */
  async function refused(arrive: (held: ReturnType<FakeLinksApi['holdAdd']>) => void) {
    const held = api.holdAdd();
    await open();
    await fill();
    await press('Add link');
    expect(button('Adding…')).toBeTruthy();
    inputs()[1]!.focus();

    arrive(held);
    await settle();

    expect(dialog().open).toBeTrue();
    expect(values()).toEqual(FILLED);
    expect(added).toEqual([]);
    expect(button('Add link').hasAttribute('aria-disabled')).toBeFalse();
  }

  it('explains a listed address at the address field, with the title of the listed link', async () => {
    await refused((held) => held.answer({ outcome: 'listed', id: 'link-1', title: 'Boss guide' }));

    expect(errors()).toEqual({ Address: 'This address is already listed for this game as "Boss guide".' });
    expect(document.activeElement).toBe(address());
    expect(alert()).toBeUndefined();
  });

  it('explains a removed address with one fixed sentence and no button, as a member gets it', async () => {
    await refused((held) => held.answer({ outcome: 'removed', id: null }));

    expect(errors()).toEqual({ Address: REMOVED });
    expect(button('Show the link')).toBeUndefined();
    expect(document.activeElement).toBe(address());
  });

  it('offers "Show the link" for a removed address with an id, as the admin gets it', async () => {
    await refused((held) => held.answer({ outcome: 'removed', id: 'link-7' }));

    expect(errors()).toEqual({ Address: REMOVED });
    expect(element.textContent).not.toContain('link-7');
    await press('Show the link');
    expect(reports).toEqual(['closed', 'shown link-7']);
  });

  it('closes on "Show the link", then reports the listed link, and keeps the typed values', async () => {
    await refused((held) => held.answer({ outcome: 'listed', id: 'link-1', title: 'Boss guide' }));
    const show = button('Show the link');
    expect(show.type).toBe('button');
    expect(show.previousElementSibling).toBe(address().closest('app-input-field'));

    await press('Show the link');

    expect(dialog().open).toBeFalse();
    expect(reports).toEqual(['closed', 'shown link-1']);
    expect(api.sent.length).toBe(1);

    await open();
    expect(values()).toEqual(FILLED);
  });

  it('drops the error and the button as soon as the address is changed', async () => {
    await refused((held) => held.answer({ outcome: 'listed', id: 'link-1', title: 'Boss guide' }));

    await type(1, 'Another title');
    expect(Object.keys(errors())).toEqual(['Address']);

    await type(0, `${ADDRESS}-2`);

    expect(errors()).toEqual({});
    expect(button('Show the link')).toBeUndefined();
  });

  it('says nothing about an address that was changed while it was added', async () => {
    const held = api.holdAdd();
    await open();
    await fill();
    await press('Add link');
    await type(0, `${ADDRESS}-2`);

    held.answer({ outcome: 'listed', id: 'link-1', title: 'Boss guide' });
    await settle();

    expect(errors()).toEqual({});
    expect(button('Show the link')).toBeUndefined();
    expect(button('Add link').hasAttribute('aria-disabled')).toBeFalse();
  });

  /** The answer "not allowed", after which the check of the session finds this state. */
  function sessionBecomes(status: SessionStatus) {
    return spyOn(session, 'refresh').and.callFake(async () => {
      session.set({ status });
      return session.state();
    });
  }

  for (const status of ['suspended', 'signedOut', 'detailsUnavailable'] as const) {
    it(`closes and reports it when the right to add is gone, for the state ${status}`, async () => {
      const refresh = sessionBecomes(status);
      const held = api.holdAdd();
      await open();
      await fill();
      await press('Add link');
      expect(button('Adding…')).toBeTruthy();

      held.fail('notAllowed');
      await settle();

      expect(refresh).toHaveBeenCalledTimes(1);
      expect(dialog().open).toBeFalse();
      expect(reports).toEqual(['closed', 'rightGone']);
      expect(values()).toEqual(FILLED);
    });
  }

  it('reports the lost right also when the form was closed meanwhile', async () => {
    sessionBecomes('suspended');
    const held = api.holdAdd();
    await open();
    await fill();
    await press('Add link');
    await press('Close form');

    held.fail('notAllowed');
    await settle();

    expect(reports).toEqual(['closed', 'rightGone']);
  });

  it('shows the notice for no answer when the person may still add links', async () => {
    const refresh = sessionBecomes('member');
    const consoleError = spyOn(console, 'error');
    await refused((held) => held.fail('notAllowed'));

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(alert()).toBe(NOT_ANSWERED);
    expect(errors()).toEqual({});
    expect(reports).toEqual([]);
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('shows markup in the title of the listed link as text', async () => {
    await refused((held) => held.answer({ outcome: 'listed', id: 'link-1', title: '<img src="x">' }));

    expect(element.querySelector('img')).toBeNull();
    expect(errors()).toEqual({ Address: 'This address is already listed for this game as "<img src="x">".' });
  });

  it('explains an address the database refuses', async () => {
    await refused((held) => held.fail('invalidAddress'));

    expect(errors()).toEqual({ Address: "This address can't be used. Check it and try again." });
    expect(document.activeElement).toBe(address());
  });

  it('says that there was no answer, and a second try works', async () => {
    await refused((held) => held.fail('unreachable'));

    expect(alert()).toBe(NOT_ANSWERED);
    expect(errors()).toEqual({});

    api.answerAdd({ outcome: 'added', id: 'link-9' });
    await press('Add link');

    expect(added).toEqual([{ id: 'link-9' }]);
    expect(dialog().open).toBeFalse();
    expect(alert()).toBeUndefined();
  });

  it('keeps the typed values when it is closed without adding', async () => {
    await open();
    await fill();
    await press('Close form');

    expect(dialog().open).toBeFalse();
    expect(fixture.componentInstance.open()).toBeFalse();
    expect(closes).toBe(1);

    await open();
    expect(values()).toEqual(FILLED);
  });

  describe('the title from YouTube', () => {
    beforeEach(async () => {
      await open();
      jasmine.clock().install();
    });

    afterEach(() => jasmine.clock().uninstall());

    const line = () => element.querySelector('.title-line')!;
    const title = () => inputs()[1]!.value;

    function enter(index: number, text: string) {
      const field = inputs()[index]!;
      field.value = text;
      field.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    }

    function wait(milliseconds: number) {
      jasmine.clock().tick(milliseconds);
      fixture.detectChanges();
    }

    /** An address, and the time after which it is asked about. */
    function paste(address: string) {
      enter(0, address);
      wait(500);
    }

    async function answer(given: string | null, request?: number) {
      youtube.answer(given, request);
      for (let turn = 0; turn < 10; turn++) await Promise.resolve();
      fixture.detectChanges();
    }

    it('has its line in the page before there is a text', () => {
      expect(line().getAttribute('role')).toBe('status');
      expect(line().textContent!.trim()).toBe('');
      expect(line().previousElementSibling).toBe(inputs()[1]!.closest('app-input-field'));
    });

    for (const [entered, plain] of [
      [SHORT, VIDEO],
      ['https://m.youtube.com/playlist?list=PLab-_12&si=abc', PLAYLIST],
    ] as const) {
      it(`asks 500 ms after the last change for ${entered} and fills the title in`, async () => {
        enter(0, entered.slice(0, -1));
        wait(499);
        enter(0, entered);
        wait(499);
        expect(youtube.asked).toEqual([]);
        expect(line().textContent!.trim()).toBe('');

        wait(1);
        expect(youtube.asked).toEqual([plain]);
        expect(line().textContent!.trim()).toBe(RUNNING);
        expect(inputs()[1]!.readOnly || inputs()[1]!.disabled).toBeFalse();

        await answer('All bosses');

        expect(title()).toBe('All bosses');
        expect(line().textContent!.trim()).toBe(FILLED_IN);
      });
    }

    it('asks for no other address', () => {
      paste(ADDRESS);
      paste('https://music.youtube.com/watch?v=aB3-_6789xY');

      expect(youtube.asked).toEqual([]);
      expect(line().textContent!.trim()).toBe('');
    });

    it('asks once for two forms of the same video', async () => {
      paste(VIDEO);
      paste(SHORT);
      await answer('All bosses');
      paste(`${VIDEO}&t=3`);

      expect(youtube.asked).toEqual([VIDEO]);
      expect(title()).toBe('All bosses');
      expect(line().textContent!.trim()).toBe(FILLED_IN);
    });

    it('says that YouTube gave no title and leaves the field as it was', async () => {
      paste(VIDEO);
      await answer(null);

      expect(line().textContent!.trim()).toBe(NO_ANSWER);
      expect(title()).toBe('');
      expect(inputs()[1]!.readOnly || inputs()[1]!.disabled).toBeFalse();
    });

    for (const [when, given] of [
      ['before', 'Their title'],
      ['before', null],
      ['during', 'Their title'],
      ['during', null],
    ] as const) {
      it(`keeps a title typed ${when} the request, with an empty line, when the answer is ${given}`, async () => {
        if (when === 'before') enter(1, 'My title');
        paste(VIDEO);
        if (when === 'during') enter(1, 'My title');

        await answer(given);

        expect(title()).toBe('My title');
        expect(line().textContent!.trim()).toBe('');
      });
    }

    it('replaces a fetched title that was not edited with the title of another address', async () => {
      paste(VIDEO);
      await answer('All bosses');

      enter(0, PLAYLIST);
      // Never the title of the video beside the address of the playlist.
      expect(title()).toBe('');
      expect(line().textContent!.trim()).toBe('');
      wait(500);
      await answer('All parts');

      expect(youtube.asked).toEqual([VIDEO, PLAYLIST]);
      expect(title()).toBe('All parts');
    });

    it('clears a fetched title and the line for any other address', async () => {
      paste(VIDEO);
      await answer('All bosses');

      enter(0, ADDRESS);

      expect(title()).toBe('');
      expect(line().textContent!.trim()).toBe('');
    });

    it('keeps an edited title when the address changes', async () => {
      paste(VIDEO);
      await answer('All bosses');
      enter(1, 'All bosses, in order');

      enter(0, ADDRESS);
      expect(title()).toBe('All bosses, in order');

      paste(OTHER_VIDEO);
      await answer('Another video');
      expect(title()).toBe('All bosses, in order');
      expect(line().textContent!.trim()).toBe('');
    });

    it('ignores the answer for an earlier address', async () => {
      paste(VIDEO);
      paste(OTHER_VIDEO);
      expect(youtube.signals.map((signal) => signal.aborted)).toEqual([true, false]);

      await answer('The first video', 0);
      expect(title()).toBe('');
      expect(line().textContent!.trim()).toBe(RUNNING);

      await answer('The other video', 1);
      expect(title()).toBe('The other video');
    });

    it('sends what stands in the fields while the title is asked, and stops with the emptied form', async () => {
      paste(VIDEO);
      enter(1, 'My title');
      const type = selects()[0]!;
      const language = selects()[1]!;
      for (const [field, value] of [[type, 'video'], [language, 'en']] as const) {
        field.value = value;
        field.dispatchEvent(new Event('change'));
      }
      fixture.detectChanges();

      button('Add link').click();
      for (let turn = 0; turn < 10; turn++) await Promise.resolve();
      wait(0);

      expect(api.sent.map((sent) => [sent.url, sent.title])).toEqual([[VIDEO, 'My title']]);
      expect(youtube.signals[0]!.aborted).toBeTrue();
      await answer('All bosses');
      expect(title()).toBe('');
      expect(line().textContent!.trim()).toBe('');
    });

    it('asks nothing after the dialog was closed, and asks when it is opened again', () => {
      enter(0, VIDEO);
      fixture.componentInstance.open.set(false);
      fixture.detectChanges();
      wait(500);
      expect(youtube.asked).toEqual([]);

      fixture.componentInstance.open.set(true);
      fixture.detectChanges();
      wait(500);
      expect(youtube.asked).toEqual([VIDEO]);
    });

    it('fills in the title of a request that was running when the dialog was closed', async () => {
      paste(VIDEO);
      fixture.componentInstance.open.set(false);
      fixture.detectChanges();

      await answer('All bosses');

      expect(title()).toBe('All bosses');
    });
  });

  describe('tags in use', () => {
    const IN_USE = ['boss', 'build', 'map'];
    const group = () => element.querySelector('[role="group"]');
    const suggested = () => [...(group()?.querySelectorAll('button') ?? [])].map((b) => b.textContent!.trim());
    const tags = () => inputs()[2]!;
    const told = () => element.querySelector('.tag-added')!;

    it('are read when the dialog opens, and anew on the next opening', async () => {
      expect(api.tagReads).toBe(0);

      await open();
      expect(api.tagReads).toBe(1);

      await press('Close form');
      expect(api.tagReads).toBe(1);
      await open();
      expect(api.tagReads).toBe(2);
    });

    it('appear below the field with their label, after the form stands', async () => {
      const answer = api.holdTags();
      await open();
      expect(group()).toBeNull();

      answer(IN_USE);
      await settle();

      expect(suggested()).toEqual(IN_USE);
      const label = element.querySelector(`#${group()!.getAttribute('aria-labelledby')}`)!;
      expect(label.textContent!.trim()).toBe('Tags in use');
      expect(group()!.previousElementSibling).toBe(tags().closest('app-input-field'));
      expect([...group()!.querySelectorAll('button')].every((b) => b.type === 'button')).toBeTrue();
    });

    it('follow what is typed and are gone when nothing fits', async () => {
      api.answerTags(IN_USE);
      await open();

      await type(2, 'map, b');
      expect(suggested()).toEqual(['boss', 'build']);

      await type(2, 'zz');
      expect(group()).toBeNull();
    });

    it('stay away without an error text when they cannot be read, and the form works', async () => {
      api.failTags();
      await open();
      await fill();

      expect(group()).toBeNull();
      expect(alert()).toBeUndefined();
      expect(errors()).toEqual({});
      await press('Add link');
      expect(api.sent.length).toBe(1);
    });

    it('puts a picked tag in place, returns to the field and says so', async () => {
      api.answerTags(IN_USE);
      await open();
      await type(2, 'map, bo');
      expect(told().getAttribute('role')).toBe('status');
      expect(told().textContent!.trim()).toBe('');

      button('boss').focus();
      await press('boss');

      expect(tags().value).toBe('map, boss, ');
      expect(document.activeElement).toBe(tags());
      expect(told().textContent!.trim()).toBe('Tag boss added.');
      expect(suggested()).toEqual(['build']);
      expect(api.sent).toEqual([]);

      await type(2, 'map, boss, x');
      expect(told().textContent!.trim()).toBe('');
    });
  });

  describe('editing a link', () => {
    const OWN = ownLink('link-1', {
      url: ADDRESS,
      title: 'All bosses',
      type: 'wiki',
      language: 'fr',
      tags: ['boss', 'boss fight'],
      description: 'All of them.\nIn order.',
    });
    const OTHER = ownLink('link-2', { title: 'The map', type: 'tool', language: 'de' });
    const SAVED = ['All bosses', 'boss, boss fight', 'wiki', 'fr', 'All of them.\nIn order.'];
    const GONE = "This link has been removed or deleted, so it can't be changed.";

    beforeEach(() => {
      fixture.componentInstance.saved.subscribe(() => reports.push(`saved${dialog().open ? ' while open' : ''}`));
      fixture.componentInstance.refused.subscribe(({ id, problem }) => reports.push(`refused ${problem} ${id}`));
      // As the page does it: the form has its link only while it is open.
      fixture.componentInstance.closed.subscribe(() => fixture.componentRef.setInput('link', null));
    });

    async function edit(own = OWN) {
      fixture.componentRef.setInput('link', own);
      await open();
    }

    it('is titled "Edit link", with the saved values and the focus on "Title"', async () => {
      await edit();

      expect(element.querySelector('h2')!.textContent!.trim()).toBe('Edit link');
      expect(values()).toEqual(SAVED);
      expect(document.activeElement).toBe(inputs()[0]!);
      expect([...element.querySelectorAll('label')].map((l) => l.textContent!.trim())).toEqual([
        'Title', 'Type', 'Language', 'Tags (optional)', 'Description (optional)',
      ]);
      expect(button('Save changes').type).toBe('submit');
      expect(button('Discard changes').type).toBe('button');
      expect(button('Add link')).toBeUndefined();
      expect(button('Close form')).toBeUndefined();
    });

    it('shows the address as text that wraps and says that it cannot be changed', async () => {
      const long = `https://example.com/${'a'.repeat(300)}`;
      await edit(ownLink('link-3', { url: long }));

      const shown = [...element.querySelectorAll('p')].find((p) => p.textContent!.trim() === long)!;
      expect(getComputedStyle(shown).overflowWrap).toBe('anywhere');
      expect(dialog().scrollWidth).toBe(dialog().clientWidth);
      expect(shown.previousElementSibling!.textContent!.trim()).toBe('Address');
      expect(shown.nextElementSibling!.textContent!.trim()).toBe(
        "The address can't be changed. To change it, delete the link and add it again.",
      );
      expect(element.querySelector('input[type=url]')).toBeNull();
    });

    for (const url of [VIDEO, PLAYLIST]) {
      it(`asks YouTube nothing for ${url}`, async () => {
        jasmine.clock().install();
        try {
          fixture.componentRef.setInput('link', ownLink('link-3', { url }));
          fixture.componentInstance.open.set(true);
          fixture.detectChanges();
          jasmine.clock().tick(1_000);
          fixture.detectChanges();

          expect(youtube.asked).toEqual([]);
          expect(element.querySelector('.title-line')!.textContent!.trim()).toBe('');
        } finally {
          jasmine.clock().uninstall();
        }
      });
    }

    it('sends the five values cleaned, and no address', async () => {
      await edit();
      await type(0, 'All bosses, in order');
      await type(1, ' Boss,  MAP ,');
      await write('  New.  ');
      await choose(0, 'video');
      await choose(1, 'en');
      await press('Save changes');

      expect(api.changes).toEqual([
        {
          id: 'link-1',
          title: 'All bosses, in order',
          type: 'video',
          language: 'en',
          tags: ['boss', 'map'],
          description: 'New.',
        },
      ]);
      // toEqual takes an address of undefined for none, so the key is looked for as well.
      expect('url' in api.changes[0]!).toBeFalse();
      expect(api.sent).toEqual([]);
    });

    it('saves a link whatever its stored address looks like', async () => {
      await edit(ownLink('link-3', { url: 'https://kim@example.com' }));
      await press('Save changes');

      expect(api.changes.map((change) => change.id)).toEqual(['link-3']);
    });

    it('keeps the rules of the fields', async () => {
      await edit();
      await type(0, '   ');
      await press('Save changes');

      expect(errors()).toEqual({ Title: 'Enter a title.' });
      expect(api.changes).toEqual([]);
    });

    it('shows "Saving…", sends once, and closes after the server has saved', async () => {
      const held = api.holdChange();
      await edit();
      await press('Save changes');

      expect(button('Saving…').getAttribute('aria-disabled')).toBe('true');
      await press('Saving…');
      expect(api.changes.length).toBe(1);
      expect(reports).toEqual([]);

      held.answer();
      await settle();

      expect(dialog().open).toBeFalse();
      expect(reports).toEqual(['saved while open', 'closed']);
    });

    for (const [how, discard] of [
      ['"Discard changes"', () => press('Discard changes')],
      ['Escape', async () => { dialog().close(); await settle(); }],
    ] as const) {
      it(`discards with ${how}, and shows the saved values again, also after another link`, async () => {
        await edit();
        await type(0, 'Changed');
        await choose(0, 'forum');
        await discard();

        expect(dialog().open).toBeFalse();
        expect(api.changes).toEqual([]);
        await edit();
        expect(values()).toEqual(SAVED);
        await discard();

        await edit(OTHER);
        expect(values()).toEqual(['The map', '', 'tool', 'de', '']);
        await choose(1, 'it');
        await discard();
        await edit();
        expect(values()).toEqual(SAVED);
      });
    }

    it('takes over nothing typed into the add form', async () => {
      await open();
      await fill();
      await press('Close form');
      await edit();

      expect(values()).toEqual(SAVED);
    });

    for (const problem of ['linkRemoved', 'noSuchLink'] as const) {
      it(`says that the link cannot be changed any more for ${problem}`, async () => {
        const held = api.holdChange();
        await edit();
        await press('Save changes');
        expect(button('Saving…')).toBeTruthy();

        held.fail(problem);
        await settle();

        expect(dialog().open).toBeTrue();
        expect(alert()).toBe(GONE);
        expect(element.querySelector('app-notice[role="alert"]')).not.toBeNull();
        expect(values()).toEqual(SAVED);
        expect(reports).toEqual([`refused ${problem} ${OWN.id}`]);
      });
    }

    it('says that there was no answer, keeps the values, and a second try works', async () => {
      const held = api.holdChange();
      await edit();
      await type(0, 'Changed');
      await press('Save changes');

      held.fail('unreachable');
      await settle();

      expect(alert()).toBe(NOT_ANSWERED);
      expect(inputs()[0]!.value).toBe('Changed');
      expect(button('Save changes').hasAttribute('aria-disabled')).toBeFalse();

      api.answerChange();
      await press('Save changes');

      expect(dialog().open).toBeFalse();
      expect(reports).toContain('saved while open');
    });

    it('reports a late answer, and leaves the form of another link as it is', async () => {
      const held = api.holdChange();
      await edit();
      await press('Save changes');
      await press('Discard changes');
      await edit(OTHER);
      expect(button('Save changes').hasAttribute('aria-disabled')).toBeFalse();

      held.answer();
      await settle();

      expect(dialog().open).toBeTrue();
      expect(inputs()[0]!.value).toBe('The map');
      expect(reports).toEqual(['closed', 'saved while open']);
    });

    for (const [when, meanwhile] of [
      ['while "Saving…" is shown', async () => undefined],
      ['after discarding and opening the same link again', async () => {
        await press('Discard changes');
        await edit();
      }],
    ] as const) {
      it(`keeps what was typed ${when} when the answer comes late`, async () => {
        const held = api.holdChange();
        await edit();
        await type(0, 'Changed');
        await press('Save changes');
        await meanwhile();
        await type(0, 'Changed again');

        held.answer();
        await settle();

        expect(dialog().open).toBeTrue();
        expect(inputs()[0]!.value).toBe('Changed again');
        expect(reports).toContain('saved while open');
        expect(button('Save changes').hasAttribute('aria-disabled')).toBeFalse();
      });
    }

    it('closes the same link opened again when the answer comes late and nothing was typed', async () => {
      const held = api.holdChange();
      await edit();
      await type(0, 'Changed');
      await press('Save changes');
      await press('Discard changes');
      await edit();

      held.answer();
      await settle();

      // It would show, and save, the values from before the change.
      expect(dialog().open).toBeFalse();
    });

    it('starts the next link without the notice of the last one', async () => {
      api.failChange('unreachable');
      await edit();
      await press('Save changes');
      await press('Discard changes');
      await edit(OTHER);

      expect(alert()).toBeUndefined();
    });

    for (const when of ['open', 'closed'] as const) {
      it(`closes and reports it when the right is gone, with the form ${when}`, async () => {
        sessionBecomes('suspended');
        const held = api.holdChange();
        await edit();
        await press('Save changes');
        if (when === 'closed') await press('Discard changes');

        held.fail('notAllowed');
        await settle();

        expect(dialog().open).toBeFalse();
        expect(reports.filter((report) => !report.startsWith('refused'))).toEqual(['closed', 'rightGone']);
      });
    }

    it('shows the notice for no answer when the person may still change links', async () => {
      const refresh = sessionBecomes('member');
      api.failChange('notAllowed');
      await edit();
      await press('Save changes');

      expect(refresh).toHaveBeenCalledTimes(1);
      expect(alert()).toBe(NOT_ANSWERED);
      expect(dialog().open).toBeTrue();
    });
  });
});
