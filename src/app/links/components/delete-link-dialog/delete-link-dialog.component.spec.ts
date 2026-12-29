import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SessionService, SessionStatus } from '@core/session.service';
import { FakeSessionService } from '@core/session.testing';
import { LinksApi } from '../../data/links.api';
import { FakeLinksApi, ownLink } from '../../data/links.testing';
import { OwnLink } from '../../model/link';
import { DeleteLinkDialogComponent } from './delete-link-dialog.component';

const OWN = ownLink('link-1', { title: 'All bosses' });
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
  const alert = () => element.querySelector('[role="alert"]')?.textContent?.trim();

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
});
