import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LinksApi, NOT_ANSWERED } from '../../data/links.api';
import { FakeLinksApi } from '../../data/links.testing';
import { LinkFormDialogComponent } from './link-form-dialog.component';

const ADDRESS = 'https://example.com/guide';
const INVALID = 'Enter a web address that starts with http:// or https://.';
const REMOVED = 'The admin removed this address from this game. Only the admin can restore it.';

describe('LinkFormDialogComponent', () => {
  let fixture: ComponentFixture<LinkFormDialogComponent>;
  let element: HTMLElement;
  let api: FakeLinksApi;
  let added: { id: string }[];
  let closes: number;

  beforeEach(() => {
    api = new FakeLinksApi();
    TestBed.configureTestingModule({ providers: [{ provide: LinksApi, useValue: api }] });
    fixture = TestBed.createComponent(LinkFormDialogComponent);
    fixture.componentRef.setInput('slug', 'elden-ring');
    fixture.componentRef.setInput('gameName', 'Elden Ring');
    element = fixture.nativeElement;
    document.body.appendChild(element);
    added = [];
    closes = 0;
    fixture.componentInstance.added.subscribe((entry) => added.push(entry));
    fixture.componentInstance.closed.subscribe(() => closes++);
    fixture.detectChanges();
  });

  afterEach(() => element.remove());

  const dialog = () => element.querySelector('dialog')!;
  const inputs = () => [...element.querySelectorAll('input')];
  const selects = () => [...element.querySelectorAll('select')];
  const address = () => inputs()[0]!;
  const button = (name: string) =>
    [...element.querySelectorAll('button')].find((b) => b.textContent!.trim() === name)!;
  const alert = () => element.querySelector('[role="alert"]')?.textContent?.trim();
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

  const values = () => [...inputs(), ...selects()].map((field) => field.value);
  const FILLED = [ADDRESS, 'All bosses', 'video', 'en'];

  it('asks for address, title, type and language, with the name of the game and nothing chosen', async () => {
    await open();

    expect(dialog().matches(':modal')).toBeTrue();
    expect(element.querySelector('h2')!.textContent!.trim()).toBe('Add a link for Elden Ring');
    expect([...element.querySelectorAll('label')].map((l) => l.textContent!.trim())).toEqual([
      'Address',
      'Title',
      'Type',
      'Language',
    ]);
    expect(values()).toEqual(['', '', '', '']);
    expect([...selects()[0]!.options].map((o) => o.textContent!.trim())).toEqual([
      'Choose a type', 'Video', 'Article', 'Wiki', 'Forum', 'Tool', 'Other',
    ]);
    expect([...selects()[1]!.options].map((o) => o.textContent!.trim())).toEqual([
      'Choose a language', 'German', 'English', 'French', 'Italian', 'Other',
    ]);
    expect(address().type).toBe('url');
    expect(address().hasAttribute('maxlength')).toBeFalse();
    expect(element.querySelector('.hint')!.textContent).toBe('Starts with http:// or https://.');
    expect(inputs()[1]!.maxLength).toBe(150);
    expect([...inputs(), ...selects()].every((f) => f.getAttribute('aria-required') === 'true')).toBeTrue();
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

  it('takes a title of spaces only for no title', async () => {
    await open();
    await fill();
    await type(1, '   ');
    await press('Add link');

    expect(errors()).toEqual({ Title: 'Enter a title.' });
    expect(api.sent).toEqual([]);
  });

  it('sends the values for the game, without tags and description', async () => {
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
    expect(values()).toEqual(['', '', '', '']);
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

  it('explains a removed address with one fixed sentence, without title or id', async () => {
    await refused((held) => held.answer({ outcome: 'removed', id: 'link-secret' }));

    expect(errors()).toEqual({ Address: REMOVED });
    expect(element.textContent).not.toContain('link-secret');
    expect(document.activeElement).toBe(address());
  });

  it('explains an address the database refuses', async () => {
    await refused((held) => held.fail('invalidAddress'));

    expect(errors()).toEqual({ Address: INVALID });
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
});
