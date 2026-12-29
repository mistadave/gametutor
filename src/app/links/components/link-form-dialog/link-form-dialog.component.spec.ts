import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SessionService, SessionStatus } from '@core/session.service';
import { FakeSessionService } from '@core/session.testing';
import { LinksApi, NOT_ANSWERED } from '../../data/links.api';
import { FakeLinksApi, ownLink } from '../../data/links.testing';
import { YoutubeApi } from '../../data/youtube.api';
import { LinkFormDialogComponent } from './link-form-dialog.component';

const ADDRESS = 'https://example.com/guide';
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

  it('offers "Show the link" for a removed address with an id, as the admin gets it', async () => {
    await refused((held) => held.answer({ outcome: 'removed', id: 'link-7' }));

    expect(errors()).toEqual({ Address: REMOVED });
    expect(element.textContent).not.toContain('link-7');
    await press('Show the link');
    expect(reports).toEqual(['closed', 'shown link-7']);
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

    it('says that YouTube gave no title and leaves the field as it was', async () => {
      paste(VIDEO);
      await answer(null);

      expect(line().textContent!.trim()).toBe(NO_ANSWER);
      expect(title()).toBe('');
      expect(inputs()[1]!.readOnly || inputs()[1]!.disabled).toBeFalse();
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
  });

  describe('tags in use', () => {
    const IN_USE = ['boss', 'build', 'map'];
    const group = () => element.querySelector('[role="group"]');
    const suggested = () => [...(group()?.querySelectorAll('button') ?? [])].map((b) => b.textContent!.trim());
    const tags = () => inputs()[2]!;
    const told = () => element.querySelector('.tag-added')!;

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
    const SAVED = ['All bosses', 'boss, boss fight', 'wiki', 'fr', 'All of them.\nIn order.'];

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
  });
});
