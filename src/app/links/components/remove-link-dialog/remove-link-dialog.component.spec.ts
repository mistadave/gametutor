import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SessionService } from '@core/session.service';
import { FakeSessionService } from '@core/session.testing';
import { LinksApi, LinksProblem, RefusedChange } from '../../data/links.api';
import { FakeLinksApi, link } from '../../data/links.testing';
import { TutorialLink } from '../../model/link';
import { RemoveLinkDialogComponent } from './remove-link-dialog.component';

const FAILED = "That didn't work. The server is not responding. Check your connection and try again.";
const GONE = "This link has been removed or deleted, so it can't be changed.";
const NO_REASON = 'Enter a reason. The author will see it.';
const LINK = link('a', { title: 'Boss guide' });

describe('RemoveLinkDialogComponent', () => {
  let fixture: ComponentFixture<RemoveLinkDialogComponent>;
  let element: HTMLElement;
  let api: FakeLinksApi;
  let session: FakeSessionService;
  let removed: TutorialLink[];
  let refused: RefusedChange[];
  let closes: number;

  beforeEach(() => {
    api = new FakeLinksApi();
    session = new FakeSessionService();
    session.set({ status: 'admin' });
    TestBed.configureTestingModule({
      providers: [
        { provide: LinksApi, useValue: api },
        { provide: SessionService, useValue: session },
      ],
    });
    fixture = TestBed.createComponent(RemoveLinkDialogComponent);
    element = fixture.nativeElement;
    document.body.appendChild(element);
    removed = [];
    refused = [];
    closes = 0;
    fixture.componentInstance.removed.subscribe((entry) => removed.push(entry));
    fixture.componentInstance.refused.subscribe((problem) => refused.push(problem));
    fixture.componentInstance.closed.subscribe(() => closes++);
    fixture.detectChanges();
  });

  afterEach(() => element.remove());

  const dialog = () => element.querySelector('dialog')!;
  const field = () => element.querySelector('input')!;
  const button = (name: string) =>
    [...element.querySelectorAll('button')].find((b) => b.textContent!.trim() === name)!;
  const alert = () => element.querySelector('[role="alert"]')?.textContent?.trim();
  const fieldError = () => element.querySelector('.error')?.textContent?.trim();

  // Two rounds: a dialog closes only with the rendering after an answer.
  async function settle() {
    for (let round = 0; round < 2; round++) {
      fixture.detectChanges();
      await new Promise((done) => setTimeout(done, 20));
      fixture.detectChanges();
    }
  }

  async function show(shown: TutorialLink | null = LINK) {
    fixture.componentRef.setInput('link', shown);
    await settle();
  }

  async function press(name: string) {
    button(name).click();
    await settle();
  }

  async function type(reason: string) {
    field().value = reason;
    field().dispatchEvent(new Event('input'));
    await settle();
  }

  /** What Enter in the field does: it submits the form with its first submit button. */
  async function enter() {
    element.querySelector('form')!.requestSubmit();
    await settle();
  }

  /** Sends the reason and lets the failure arrive after "Removing…" stands on the page. */
  async function sendAndFail(problem: LinksProblem) {
    const held = api.holdRemove();
    await type('Off topic');
    await press('Remove link');
    expect(button('Removing…')).toBeTruthy();
    held.fail(problem);
    await settle();
  }

  it('is closed without a link', () => {
    expect(dialog().open).toBeFalse();
    expect(element.querySelector('form')).toBeNull();
  });

  it('asks with the title of the link and a required reason, which has the focus', async () => {
    await show();

    expect(dialog().matches(':modal')).toBeTrue();
    expect(element.querySelector('h2')?.textContent?.trim()).toBe('Remove this link?');
    expect(element.querySelector('dialog > p')?.textContent?.trim()).toBe(
      '"Boss guide" disappears for visitors. Its author sees your reason on "My links". ' +
        "The address can't be added to this game again until you restore the link.",
    );
    expect(element.querySelector('label')?.textContent?.trim()).toBe('Reason');
    expect(field().getAttribute('aria-required')).toBe('true');
    expect(field().getAttribute('maxlength')).toBe('200');
    expect(document.activeElement).toBe(field());
    expect(button('Remove link').classList).toContain('danger');
    expect(button('Remove link').type).toBe('submit');
    expect(button('Keep link').type).toBe('button');
  });

  for (const [what, reason] of [
    ['an empty reason', ''],
    ['a reason of spaces only', '   '],
  ]) {
    it(`refuses ${what} at the field and sends nothing`, async () => {
      await show();
      await type(reason);
      button('Keep link').focus();

      await enter();

      expect(fieldError()).toBe(NO_REASON);
      expect(document.activeElement).toBe(field());
      expect(api.removals).toEqual([]);
      expect(dialog().open).toBeTrue();
    });
  }

  it('sends a reason of 200 characters with Enter, reports the link and closes', async () => {
    await show();
    await type('x'.repeat(200));

    await enter();

    expect(api.removals).toEqual([['a', 'x'.repeat(200)]]);
    expect(removed).toEqual([LINK]);
    expect(dialog().open).toBeFalse();
    expect(closes).toBe(1);
  });

  it('sends once, says that it is working and reports only what the server confirms', async () => {
    const held = api.holdRemove();
    await show();
    await type('  Off topic  ');

    await press('Remove link');
    await press('Removing…');

    expect(button('Removing…').getAttribute('aria-disabled')).toBe('true');
    expect(api.removals).toEqual([['a', 'Off topic']]);
    expect(dialog().open).toBeTrue();
    expect(removed).toEqual([]);
    held.answer();
    await settle();
    expect(removed).toEqual([LINK]);
    expect(dialog().open).toBeFalse();
  });

  it('changes nothing with "Keep link", and forgets what was typed', async () => {
    await show();
    await type('Off topic');

    await press('Keep link');

    expect(dialog().open).toBeFalse();
    expect(api.removals).toEqual([]);
    expect(closes).toBe(1);
    await show(null);
    await show();
    expect(field().value).toBe('');
  });

  it('shows a failure, keeps the reason and takes a second try', async () => {
    await show();

    await sendAndFail('unreachable');

    expect(alert()).toBe(FAILED);
    expect(field().value).toBe('Off topic');
    expect(dialog().open).toBeTrue();
    expect(refused).toEqual([{ id: LINK.id, problem: 'unreachable' }]);

    api.answerRemove();
    await press('Remove link');
    expect(removed).toEqual([LINK]);
  });

  for (const problem of ['linkRemoved', 'noSuchLink'] as const) {
    it(`says that the link is removed or gone when it is refused with ${problem}`, async () => {
      await show();

      await sendAndFail(problem);

      expect(alert()).toBe(GONE);
      expect(dialog().open).toBeTrue();
      expect(refused).toEqual([{ id: LINK.id, problem }]);
      expect(removed).toEqual([]);
    });
  }

  it('checks the session again when the database refuses the right, and closes for a former admin', async () => {
    spyOn(session, 'refresh').and.callFake(async () => {
      session.set({ status: 'member' });
      return session.state();
    });
    await show();

    await sendAndFail('notAllowed');

    expect(session.refresh).toHaveBeenCalledTimes(1);
    expect(refused).toEqual([{ id: LINK.id, problem: 'notAllowed' }]);
    expect(dialog().open).toBeFalse();
  });

  it('keeps the question when the session still says admin', async () => {
    await show();

    await sendAndFail('notAllowed');

    expect(session.refreshCalls).toBe(1);
    expect(refused).toEqual([]);
    expect(alert()).toBe(FAILED);
    expect(dialog().open).toBeTrue();
  });

  it('starts over for the next link, and an old answer does not close it', async () => {
    const held = api.holdRemove();
    await show();
    await enter();
    await type('Off topic');
    await press('Remove link');
    await press('Keep link');
    await show(null);

    await show(link('b', { title: 'Other guide' }));
    expect(field().value).toBe('');
    expect(fieldError()).toBeUndefined();
    expect(button('Remove link').getAttribute('aria-disabled')).toBeNull();
    held.answer();
    await settle();

    expect(dialog().open).toBeTrue();
    expect(removed).toEqual([LINK]);
  });
});
