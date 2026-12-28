import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MembersApi, MembersProblem } from '../../data/members.api';
import { account, FakeMembersApi } from '../../data/members.testing';
import { Account } from '../../model/account';
import { SuspendDialogComponent } from './suspend-dialog.component';

const FAILED = "That didn't work. The server is not responding. Check your connection and try again.";
const NO_REASON = 'Enter a reason. The member will see it.';
const MEMBER = account();

describe('SuspendDialogComponent', () => {
  let fixture: ComponentFixture<SuspendDialogComponent>;
  let element: HTMLElement;
  let api: FakeMembersApi;
  let suspended: Account[];
  let refused: MembersProblem[];
  let closes: number;

  beforeEach(() => {
    api = new FakeMembersApi();
    TestBed.configureTestingModule({ providers: [{ provide: MembersApi, useValue: api }] });
    fixture = TestBed.createComponent(SuspendDialogComponent);
    element = fixture.nativeElement;
    document.body.appendChild(element);
    suspended = [];
    refused = [];
    closes = 0;
    fixture.componentInstance.suspended.subscribe((entry) => suspended.push(entry));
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

  async function show(shown: Account | null = MEMBER) {
    fixture.componentRef.setInput('account', shown);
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

  it('asks with the name and a required reason, which has the focus', async () => {
    await show();

    expect(dialog().matches(':modal')).toBeTrue();
    expect(element.querySelector('h2')?.textContent?.trim()).toBe('Suspend Pixel_Pete?');
    expect(element.querySelector('dialog > p')?.textContent?.trim()).toBe(
      'They can still sign in and browse, but cannot contribute. They will see the reason you enter.',
    );
    expect(element.querySelector('label')?.textContent?.trim()).toBe('Reason');
    expect(field().getAttribute('aria-required')).toBe('true');
    expect(field().getAttribute('maxlength')).toBe('200');
    expect(document.activeElement).toBe(field());
    expect(button('Suspend member').classList).toContain('danger');
    expect(button('Suspend member').type).toBe('submit');
    expect(button('Keep member active').type).toBe('button');
  });

  for (const [what, reason] of [
    ['an empty reason', ''],
    ['a reason of spaces only', '   '],
  ]) {
    it(`refuses ${what} at the field and sends nothing`, async () => {
      await show();
      await type(reason);
      button('Keep member active').focus();

      await enter();

      expect(fieldError()).toBe(NO_REASON);
      expect(document.activeElement).toBe(field());
      expect(api.calls).toEqual([]);
      expect(dialog().open).toBeTrue();
    });
  }

  it('sends a reason of 200 characters with Enter', async () => {
    await show();
    await type('x'.repeat(200));

    await enter();

    expect(api.calls).toEqual([['suspend', 'member-1', 'x'.repeat(200)]]);
    expect(suspended).toEqual([MEMBER]);
    expect(dialog().open).toBeFalse();
    expect(closes).toBe(1);
  });

  it('sends once and says that it is working', async () => {
    const answer = api.holdChange();
    await show();
    await type('  Spam  ');

    await press('Suspend member');
    await press('Suspending…');

    expect(button('Suspending…').getAttribute('aria-disabled')).toBe('true');
    expect(api.calls).toEqual([['suspend', 'member-1', 'Spam']]);
    expect(dialog().open).toBeTrue();
    expect(suspended).toEqual([]);
    answer();
    await settle();
    expect(suspended).toEqual([MEMBER]);
  });

  it('changes nothing with "Keep member active"', async () => {
    await show();
    await type('Spam');

    await press('Keep member active');

    expect(dialog().open).toBeFalse();
    expect(api.calls).toEqual([]);
    expect(closes).toBe(1);
  });

  it('shows a failure, keeps the reason and takes a second try', async () => {
    api.failChange('unreachable');
    await show();
    await type('Spam');

    await press('Suspend member');

    expect(alert()).toBe(FAILED);
    expect(field().value).toBe('Spam');
    expect(dialog().open).toBeTrue();
    expect(refused).toEqual(['unreachable']);

    api.answerChange();
    await press('Suspend member');
    expect(suspended).toEqual([MEMBER]);
  });

  it('starts over for the next member, and an old answer does not close it', async () => {
    const answer = api.holdChange();
    await show();
    await enter();
    await type('Spam');
    await press('Suspend member');
    await press('Keep member active');
    await show(null);

    await show(account({ userId: 'member-2', pseudonym: 'Zoe' }));
    expect(field().value).toBe('');
    expect(fieldError()).toBeUndefined();
    expect(button('Suspend member').getAttribute('aria-disabled')).toBeNull();
    answer();
    await settle();

    expect(dialog().open).toBeTrue();
    expect(suspended).toEqual([MEMBER]);
  });
});
