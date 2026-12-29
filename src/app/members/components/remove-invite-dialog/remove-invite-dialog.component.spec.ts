import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MembersApi, MembersProblem } from '../../data/members.api';
import { EXAMPLE_INVITE, FakeMembersApi } from '../../data/members.testing';
import { Account } from '../../model/account';
import { RemoveInviteDialogComponent } from './remove-invite-dialog.component';

const FAILED = "That didn't work. The server is not responding. Check your connection and try again.";

describe('RemoveInviteDialogComponent', () => {
  let fixture: ComponentFixture<RemoveInviteDialogComponent>;
  let element: HTMLElement;
  let api: FakeMembersApi;
  let removed: Account[];
  let refused: MembersProblem[];
  let closes: number;

  beforeEach(() => {
    api = new FakeMembersApi();
    TestBed.configureTestingModule({ providers: [{ provide: MembersApi, useValue: api }] });
    fixture = TestBed.createComponent(RemoveInviteDialogComponent);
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

  const dialog = () => element.querySelector('dialog');
  const button = (name: string) =>
    [...element.querySelectorAll('button')].find((b) => b.textContent!.trim() === name)!;
  const alert = () => element.querySelector('[role="alert"]')?.textContent?.trim();

  // Two rounds: a dialog closes and a reload starts only with the rendering after an answer.
  async function settle() {
    for (let round = 0; round < 2; round++) {
      fixture.detectChanges();
      await new Promise((done) => setTimeout(done, 20));
      fixture.detectChanges();
    }
  }

  async function show(shown: Account | null = EXAMPLE_INVITE) {
    fixture.componentRef.setInput('account', shown);
    await settle();
  }

  async function press(name: string) {
    button(name).click();
    await settle();
  }

  it('removes the invite once, then reports it and closes', async () => {
    const answer = api.holdChange();
    await show();

    await press('Remove invite');
    await press('Removing…');

    expect(button('Removing…').getAttribute('aria-disabled')).toBe('true');
    expect(api.calls).toEqual([['removeInvite', 'invite-1']]);
    expect(dialog()!.open).toBeTrue();
    expect(removed).toEqual([]);

    answer();
    await settle();
    expect(removed).toEqual([EXAMPLE_INVITE]);
    expect(dialog()!.open).toBeFalse();
    expect(closes).toBe(1);
  });

  it('says that the person has joined meanwhile and removes nothing', async () => {
    api.failChange('alreadyJoined');
    await show();

    await press('Remove invite');

    expect(alert()).toBe('This person has already joined. Reload the members.');
    expect(dialog()!.open).toBeTrue();
    expect(removed).toEqual([]);
    expect(refused).toEqual(['alreadyJoined']);
  });

  it('shows a failure and takes a second try', async () => {
    api.failChange('unreachable');
    await show();
    await press('Remove invite');

    expect(alert()).toBe(FAILED);
    expect(button('Remove invite').getAttribute('aria-disabled')).toBeNull();

    api.answerChange();
    await press('Remove invite');
    expect(removed).toEqual([EXAMPLE_INVITE]);
  });
});
