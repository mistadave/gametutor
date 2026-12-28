import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MembersApi, MembersProblem } from '../../data/members.api';
import { account, FakeMembersApi } from '../../data/members.testing';
import { Account } from '../../model/account';
import { ReinstateDialogComponent } from './reinstate-dialog.component';

const FAILED = "That didn't work. The server is not responding. Check your connection and try again.";
const MEMBER = account({ suspendedAt: new Date(2026, 11, 27), suspensionReason: 'Spam' });

describe('ReinstateDialogComponent', () => {
  let fixture: ComponentFixture<ReinstateDialogComponent>;
  let element: HTMLElement;
  let api: FakeMembersApi;
  let reinstated: Account[];
  let refused: MembersProblem[];
  let closes: number;

  beforeEach(() => {
    api = new FakeMembersApi();
    TestBed.configureTestingModule({ providers: [{ provide: MembersApi, useValue: api }] });
    fixture = TestBed.createComponent(ReinstateDialogComponent);
    element = fixture.nativeElement;
    document.body.appendChild(element);
    reinstated = [];
    refused = [];
    closes = 0;
    fixture.componentInstance.reinstated.subscribe((entry) => reinstated.push(entry));
    fixture.componentInstance.refused.subscribe((problem) => refused.push(problem));
    fixture.componentInstance.closed.subscribe(() => closes++);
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

  async function show(shown: Account | null = MEMBER) {
    fixture.componentRef.setInput('account', shown);
    await settle();
  }

  async function press(name: string) {
    button(name).click();
    await settle();
  }

  it('asks with the name and puts the focus on "Keep suspension"', async () => {
    await show();

    expect(dialog().matches(':modal')).toBeTrue();
    expect(element.querySelector('h2')?.textContent?.trim()).toBe('Reinstate Pixel_Pete?');
    expect(element.querySelector('dialog > p')?.textContent?.trim()).toBe(
      'They can contribute again. The notice and its reason are removed.',
    );
    expect(document.activeElement).toBe(button('Keep suspension'));
    expect(button('Reinstate member').classList).toContain('primary');
  });

  it('changes nothing with "Keep suspension"', async () => {
    await show();

    await press('Keep suspension');

    expect(dialog().open).toBeFalse();
    expect(api.calls).toEqual([]);
    expect(closes).toBe(1);
  });

  it('reinstates once, then reports it and closes', async () => {
    const answer = api.holdChange();
    await show();

    await press('Reinstate member');
    await press('Reinstating…');

    expect(button('Reinstating…').getAttribute('aria-disabled')).toBe('true');
    expect(api.calls).toEqual([['reinstate', 'member-1']]);
    expect(reinstated).toEqual([]);
    answer();
    await settle();
    expect(reinstated).toEqual([MEMBER]);
    expect(dialog().open).toBeFalse();
  });

  it('shows a failure and takes a second try', async () => {
    api.failChange('unreachable');
    await show();

    await press('Reinstate member');

    expect(alert()).toBe(FAILED);
    expect(dialog().open).toBeTrue();
    expect(refused).toEqual(['unreachable']);

    api.answerChange();
    await press('Reinstate member');
    expect(reinstated).toEqual([MEMBER]);
  });
});
