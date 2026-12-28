import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SessionService, SessionStatus } from '@core/session.service';
import { FakeSessionService } from '@core/session.testing';
import { LinksApi, NOT_ANSWERED } from '../../data/links.api';
import { FakeLinksApi, ownLink } from '../../data/links.testing';
import { OwnLink } from '../../model/link';
import { DeleteLinkDialogComponent } from './delete-link-dialog.component';

const OWN = ownLink('link-1', { title: 'All bosses' });
const OTHER = ownLink('link-2', { title: 'The map' });
const REMOVED = "The admin has removed this link, so it can't be deleted.";
const GONE = "This link has been removed or deleted, so it can't be changed.";

describe('DeleteLinkDialogComponent', () => {
  let fixture: ComponentFixture<DeleteLinkDialogComponent>;
  let element: HTMLElement;
  let api: FakeLinksApi;
  let session: FakeSessionService;
  /** What the question reported, in order. */
  let reports: string[];
  let deleted: OwnLink[];

  beforeEach(() => {
    api = new FakeLinksApi();
    session = new FakeSessionService();
    session.set({ status: 'member' });
    TestBed.configureTestingModule({
      providers: [
        { provide: LinksApi, useValue: api },
        { provide: SessionService, useValue: session },
      ],
    });
    fixture = TestBed.createComponent(DeleteLinkDialogComponent);
    element = fixture.nativeElement;
    document.body.appendChild(element);
    reports = [];
    deleted = [];
    const report = (name: string) => reports.push(`${name}${dialog().open ? ' while open' : ''}`);
    fixture.componentInstance.deleted.subscribe((link) => {
      deleted.push(link);
      report('deleted');
    });
    fixture.componentInstance.refused.subscribe(({ id, problem }) => report(`refused ${problem} ${id}`));
    fixture.componentInstance.closed.subscribe(() => {
      report('closed');
      // As the page does it: the question has its link only while it is open.
      fixture.componentRef.setInput('link', null);
    });
    fixture.detectChanges();
  });

  afterEach(() => element.remove());

  const dialog = () => element.querySelector('dialog')!;
  const button = (name: string) =>
    [...element.querySelectorAll('button')].find((b) => b.textContent!.trim() === name)!;
  const paragraph = () => dialog().querySelector('p')!.textContent!.trim();
  const alert = () => element.querySelector('[role="alert"]')?.textContent?.trim();
  const status = () => element.querySelector('[role="status"]')!.textContent!.trim();

  // Two rounds: a dialog closes only with the rendering after an answer.
  async function settle() {
    for (let round = 0; round < 2; round++) {
      fixture.detectChanges();
      await new Promise((done) => setTimeout(done, 20));
      fixture.detectChanges();
    }
  }

  async function ask(link = OWN) {
    fixture.componentRef.setInput('link', link);
    await settle();
  }

  async function press(name: string) {
    button(name).click();
    await settle();
  }

  it('stays closed without a link', () => {
    expect(dialog().open).toBeFalse();
    expect(element.querySelector('button')).toBeNull();
  });

  it('names the link, says what deleting means and focuses "Keep link"', async () => {
    await ask();

    expect(dialog().matches(':modal')).toBeTrue();
    expect(element.querySelector('h2')!.textContent!.trim()).toBe('Delete this link?');
    expect(paragraph()).toBe('"All bosses" is deleted for good. Anyone can add the same address again.');
    expect(button('Delete link').classList).toContain('danger');
    expect([...element.querySelectorAll('button')].every((b) => b.type === 'button')).toBeTrue();
    expect(document.activeElement).toBe(button('Keep link'));
  });

  for (const [how, keep] of [
    ['"Keep link"', () => press('Keep link')],
    ['Escape', async () => { dialog().close(); await settle(); }],
  ] as const) {
    it(`deletes nothing with ${how}`, async () => {
      await ask();
      await keep();

      expect(dialog().open).toBeFalse();
      expect(api.deletions).toEqual([]);
      expect(reports).toEqual(['closed']);
    });
  }

  it('shows "Deleting…", sends once, and closes after the server has deleted', async () => {
    const held = api.holdDelete();
    await ask();
    await press('Delete link');

    expect(button('Deleting…').getAttribute('aria-disabled')).toBe('true');
    await press('Deleting…');
    expect(api.deletions).toEqual(['link-1']);
    expect(reports).toEqual([]);

    held.answer();
    await settle();

    expect(dialog().open).toBeFalse();
    expect(deleted).toEqual([OWN]);
    expect(reports).toEqual(['deleted while open', 'closed']);
  });

  it('no longer offers to keep the link while the deletion is on its way, and says so', async () => {
    const held = api.holdDelete();
    await ask();
    expect(status()).toBe('');

    await press('Delete link');

    expect(button('Keep link')).toBeUndefined();
    expect(status()).toBe("The deletion is on its way and can't be stopped.");
    expect(button('Close')).toBeTruthy();

    held.fail('unreachable');
    await settle();

    expect(button('Keep link')).toBeTruthy();
    expect(button('Close')).toBeUndefined();
    expect(status()).toBe('');
  });

  for (const [problem, sentence] of [
    ['linkRemoved', REMOVED],
    ['noSuchLink', GONE],
  ] as const) {
    it(`explains ${problem} in the question and reports it`, async () => {
      const held = api.holdDelete();
      await ask();
      await press('Delete link');
      expect(button('Deleting…')).toBeTruthy();

      held.fail(problem);
      await settle();

      expect(dialog().open).toBeTrue();
      expect(alert()).toBe(sentence);
      expect(element.querySelector('app-notice[role="alert"]')).not.toBeNull();
      expect(reports).toEqual([`refused ${problem} link-1 while open`]);
    });
  }

  it('says that there was no answer, and a second try works', async () => {
    const held = api.holdDelete();
    await ask();
    await press('Delete link');

    held.fail('unreachable');
    await settle();

    expect(alert()).toBe(NOT_ANSWERED);
    expect(button('Delete link').hasAttribute('aria-disabled')).toBeFalse();

    api.answerDelete();
    await press('Delete link');

    expect(deleted).toEqual([OWN]);
    expect(dialog().open).toBeFalse();
  });

  it('reports a late deletion, and leaves the question about another link as it is', async () => {
    const held = api.holdDelete();
    await ask();
    await press('Delete link');
    await press('Close');
    await ask(OTHER);
    expect(button('Delete link').hasAttribute('aria-disabled')).toBeFalse();

    held.answer();
    await settle();

    expect(dialog().open).toBeTrue();
    expect(paragraph()).toContain('The map');
    expect(deleted).toEqual([OWN]);
  });

  it('starts the next question without the notice of the last one', async () => {
    api.failDelete('unreachable');
    await ask();
    await press('Delete link');
    await press('Keep link');
    await ask(OTHER);

    expect(alert()).toBeUndefined();
  });

  /** The answer "not allowed", after which the check of the session finds this state. */
  function sessionBecomes(status: SessionStatus) {
    return spyOn(session, 'refresh').and.callFake(async () => {
      session.set({ status });
      return session.state();
    });
  }

  it('closes and reports it when the right is gone', async () => {
    const refresh = sessionBecomes('suspended');
    api.failDelete('notAllowed');
    await ask();
    await press('Delete link');

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(dialog().open).toBeFalse();
    expect(reports).toEqual(['refused notAllowed link-1 while open', 'closed']);
  });

  it('shows the notice for no answer when the person may still delete links', async () => {
    sessionBecomes('member');
    api.failDelete('notAllowed');
    await ask();
    await press('Delete link');

    expect(dialog().open).toBeTrue();
    expect(alert()).toBe(NOT_ANSWERED);
    expect(reports).toEqual([]);
  });

  it('shows markup in the title as text, and a long title stays within the dialog', async () => {
    await ask(ownLink('link-3', { title: `<img src="x">${'a'.repeat(137)}` }));

    expect(element.querySelector('img')).toBeNull();
    expect(paragraph()).toContain('<img src="x">');
    expect(dialog().scrollWidth).toBe(dialog().clientWidth);
  });
});
