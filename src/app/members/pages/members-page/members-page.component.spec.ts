import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SessionService } from '@core/session.service';
import { FakeSessionService } from '@core/session.testing';
import { MembersApi } from '../../data/members.api';
import { account, EXAMPLE_ADMIN, EXAMPLE_INVITE, EXAMPLE_LINK, FakeMembersApi } from '../../data/members.testing';
import { MembersPageComponent } from './members-page.component';

describe('MembersPageComponent', () => {
  let fixture: ComponentFixture<MembersPageComponent>;
  let element: HTMLElement;
  let api: FakeMembersApi;
  let session: FakeSessionService;

  function open() {
    fixture = TestBed.createComponent(MembersPageComponent);
    element = fixture.nativeElement;
    document.body.appendChild(element);
    fixture.detectChanges();
  }

  beforeEach(() => {
    api = new FakeMembersApi();
    session = new FakeSessionService();
    session.set({ status: 'admin', userId: EXAMPLE_ADMIN.userId });
    TestBed.configureTestingModule({
      providers: [
        { provide: MembersApi, useValue: api },
        { provide: SessionService, useValue: session },
      ],
    });
    open();
  });

  afterEach(() => element.remove());

  /** Leaves the page and opens it again, so that it reads what the fake now answers. */
  async function reopen() {
    element.remove();
    fixture.destroy();
    open();
    await settle();
  }

  const heading = (name: string) =>
    [...element.querySelectorAll('h2')].find((h) => h.textContent!.trim() === name)!;
  const section = (name: string) => heading(name)?.closest('section') ?? null;
  const rowNames = (name: string) =>
    [...(section(name)?.querySelectorAll('app-account-row .name') ?? [])].map((p) => p.textContent!.trim());
  const emptyLine = (name: string) => section(name)?.querySelector('.empty')?.textContent?.trim();
  const listReads = () => api.calls.filter(([method]) => method === 'listAccounts').length;
  const NO_INVITES = 'No open invites. Create a link above to invite someone.';
  const ALONE = 'Nobody else has joined yet. Create an invite link above and send it to a friend.';

  const dialog = () => element.querySelector('dialog')!;
  const email = () => element.querySelector<HTMLInputElement>('input[type="email"]')!;
  const button = (name: string) =>
    [...element.querySelectorAll('button')].find((b) => b.textContent!.trim() === name)!;
  const shownLink = () => dialog().querySelector('input')?.value;
  const held = () => (fixture.componentInstance as unknown as { shown: () => unknown }).shown();

  // Two rounds: a dialog closes and a reload starts only with the rendering after an answer.
  async function settle() {
    for (let round = 0; round < 2; round++) {
      fixture.detectChanges();
      await new Promise((done) => setTimeout(done, 20));
      fixture.detectChanges();
    }
  }

  async function invite(address = 'kim@example.com') {
    email().value = address;
    email().dispatchEvent(new Event('input'));
    button('Create invite link').focus();
    button('Create invite link').click();
    await settle();
  }

  it('has the heading "Members" and the section "Invite someone"', () => {
    expect(element.querySelector('h1')?.textContent?.trim()).toBe('Members');
    const section = element.querySelector('section')!;
    const name = document.getElementById(section.getAttribute('aria-labelledby') ?? '');
    expect(name?.textContent?.trim()).toBe('Invite someone');
    expect(section.querySelector('input[type="email"]')).not.toBeNull();
  });

  it('shows a link for the address the portal is open at', async () => {
    await invite();

    expect(dialog().open).toBeTrue();
    expect(dialog().querySelector('h2')?.textContent?.trim()).toBe('Invite link for kim@example.com');
    expect(shownLink()).toBe(new URL('join#token_hash=example-token&type=invite', document.baseURI).href);
  });

  it('sends a finished account to the new password page', async () => {
    api.answer({ ...EXAMPLE_LINK, type: 'recovery', joined: true });
    await invite();

    expect(shownLink()).toBe(
      new URL('new-password#token_hash=example-token&type=recovery', document.baseURI).href,
    );
  });

  for (const [how, close] of [
    ['"Close link"', () => button('Close link').click()],
    ['Escape', () => dialog().requestClose()],
  ] as const) {
    it(`keeps the link nowhere after ${how} and puts the focus in the email field`, async () => {
      await invite();

      close();
      await settle();

      expect(dialog().open).toBeFalse();
      expect(held()).toBeNull();
      expect(element.innerHTML).not.toContain('example-token');
      expect([...element.querySelectorAll('input')].map((input) => input.value)).toEqual(['']);
      expect(document.activeElement).toBe(email());
    });
  }

  it('lists open invites newest first and members by pseudonym', async () => {
    const older = account({ ...EXAMPLE_INVITE, userId: 'invite-2', email: 'old@example.com', linkSentAt: new Date(2026, 0, 1) });
    api.answerAccounts([
      older,
      account({ userId: 'm2', pseudonym: 'Zoe' }),
      EXAMPLE_ADMIN,
      EXAMPLE_INVITE,
      account({ userId: 'm1', pseudonym: 'anna' }),
    ]);
    await reopen();

    expect(rowNames('Open invites')).toEqual(['kim@example.com', 'old@example.com']);
    expect(rowNames('Members')).toEqual(['anna', 'Chief', 'Zoe']);
    expect(section('Open invites')!.querySelectorAll('ul > li').length).toBe(2);
    expect(emptyLine('Open invites')).toBeUndefined();
    expect(emptyLine('Members')).toBeUndefined();
  });

  it('gives only the row of the signed-in admin no action', async () => {
    api.answerAccounts([EXAMPLE_ADMIN, account()]);
    await reopen();

    const [own, other] = [...element.querySelectorAll('app-account-row')];
    expect(own.querySelectorAll('button').length).toBe(0);
    expect(own.textContent).toContain('You');
    expect(other.querySelectorAll('button').length).toBe(2);
    expect(element.textContent).not.toContain('admin role');
  });

  it('has its own texts for no open invites and only the admin', async () => {
    api.answerAccounts([EXAMPLE_ADMIN]);
    await reopen();

    expect(emptyLine('Open invites')).toBe(NO_INVITES);
    expect(rowNames('Members')).toEqual(['Chief']);
    expect(emptyLine('Members')).toBe(ALONE);
    expect(email()).not.toBeNull();
  });

  it('says that the members are loading, with a usable invite form', async () => {
    api.holdAccounts();
    await reopen();

    expect(element.querySelector('app-status-message')?.textContent?.trim()).toBe('Loading members…');
    expect(section('Open invites')).toBeNull();
    expect(section('Members')).toBeNull();
    await invite();
    expect(dialog().open).toBeTrue();
  });

  it('shows a failed load as an error, never as an empty list', async () => {
    const log = spyOn(console, 'error');
    api.failAccounts();
    await reopen();

    const box = element.querySelector('app-status-message[role="alert"]')!;
    expect(box.querySelector('h2')?.textContent?.trim()).toBe("Members can't be loaded");
    expect(box.querySelector('p')?.textContent?.trim()).toContain('The server is not responding.');
    expect(element.querySelector('ul')).toBeNull();
    expect(element.textContent).not.toContain(NO_INVITES);
    expect(element.textContent).not.toContain(ALONE);
    expect(email()).not.toBeNull();
    expect(log).toHaveBeenCalled();
    expect(session.refreshCalls).toBe(0);
  });

  it('asks for the session again when the database refuses the list', async () => {
    spyOn(console, 'error');
    api.failAccounts('notAdmin');
    await reopen();

    expect(session.refreshCalls).toBe(1);
  });

  it('reads again with "Reload members", after moving the focus to the heading', async () => {
    spyOn(console, 'error');
    api.failAccounts();
    await reopen();
    const answer = api.holdAccounts();

    button('Reload members').focus();
    button('Reload members').click();
    await settle();

    expect(document.activeElement).toBe(element.querySelector('h1'));
    expect(element.textContent).toContain('Loading members…');
    answer([EXAMPLE_ADMIN]);
    await settle();
    expect(rowNames('Members')).toEqual(['Chief']);
  });

  it('reads the lists again after an invite and keeps them visible meanwhile', async () => {
    api.answerAccounts([EXAMPLE_ADMIN]);
    await reopen();
    const before = listReads();
    const answer = api.holdAccounts();

    await invite();

    expect(listReads()).toBe(before + 1);
    expect(rowNames('Members')).toEqual(['Chief']);
    expect(element.textContent).not.toContain('Loading members…');
    answer([EXAMPLE_ADMIN, EXAMPLE_INVITE]);
    await settle();
    expect(rowNames('Open invites')).toEqual(['kim@example.com']);
  });

  it('reads once more when a change comes while the lists are still being read', async () => {
    const answer = api.holdAccounts();
    await reopen();
    await invite();
    const before = listReads();

    api.answerAccounts([EXAMPLE_ADMIN, EXAMPLE_INVITE]);
    answer([EXAMPLE_ADMIN]);
    await settle();

    expect(listReads()).toBe(before + 1);
    expect(rowNames('Open invites')).toEqual(['kim@example.com']);
  });

  it('holds no account data once the page is left', async () => {
    api.holdAccounts();
    await reopen();
    const signal = api.listSignal!;

    api.answerAccounts([EXAMPLE_ADMIN, EXAMPLE_INVITE]);
    await reopen();
    expect(signal.aborted).toBeTrue();
    api.holdAccounts();
    await reopen();

    expect(element.textContent).toContain('Loading members…');
    expect(element.querySelector('app-account-row')).toBeNull();
  });

  describe('actions of a row', () => {
    const MEMBER = account();
    const FAILED = "That didn't work. The server is not responding. Check your connection and try again.";
    const JOINED = 'This person has already joined. Reload the members.';
    const NEW_LINK = 'New invite link for kim@example.com';
    const REMOVE = 'Remove invite for kim@example.com';
    const RECOVERY = 'Create recovery link for Pixel_Pete';

    const rows = () => [...element.querySelectorAll('app-account-row')];
    const row = (name: string) => rows().find((r) => r.querySelector('.name')!.textContent!.trim() === name)!;
    const alertIn = (name: string) => row(name).querySelector('[role="alert"]')?.textContent?.trim();
    const removeDialog = () => element.querySelector<HTMLDialogElement>('app-remove-invite-dialog dialog')!;
    const announcer = () => element.querySelector('p[role="status"]')!;

    async function press(name: string) {
      button(name).focus();
      button(name).click();
      await settle();
    }

    beforeEach(async () => {
      api.answerAccounts([EXAMPLE_ADMIN, EXAMPLE_INVITE, MEMBER]);
      await reopen();
    });

    it('renews an invite at once and reads the lists again', async () => {
      const before = listReads();

      await press(NEW_LINK);

      expect(api.calls.filter(([method]) => method === 'createInvite')).toEqual([['createInvite', 'kim@example.com']]);
      expect(dialog().querySelector('h2')?.textContent?.trim()).toBe('Invite link for kim@example.com');
      expect(listReads()).toBe(before + 1);
    });

    it('creates a recovery link for a member at once', async () => {
      api.answer({ ...EXAMPLE_LINK, type: 'recovery', joined: true });

      await press(RECOVERY);

      expect(api.calls).toContain(['createRecovery', 'member-1']);
      expect(dialog().querySelector('h2')?.textContent?.trim()).toBe('Recovery link for Pixel_Pete');
    });

    const links = () => api.calls.filter(([method]) => method === 'createInvite' || method === 'createRecovery');
    const disabled = (name: string) => button(name).getAttribute('aria-disabled') === 'true';

    it('asks for one link at a time, over all rows and the invite form', async () => {
      api.wait();

      await press(NEW_LINK);
      const working = button('Creating link… for kim@example.com');
      working.click();
      await press(RECOVERY);
      await invite('second@example.com');

      expect(links()).toEqual([['createInvite', 'kim@example.com']]);
      expect(working.getAttribute('aria-disabled')).toBe('true');
      expect(disabled(RECOVERY)).toBeTrue();
      expect(disabled('Create invite link')).toBeTrue();
      expect(email().value).toBe('second@example.com');
    });

    it('asks for no row link while the invite form creates one', async () => {
      api.wait();

      await invite('second@example.com');
      await press(RECOVERY);

      expect(links()).toEqual([['createInvite', 'second@example.com']]);
      expect(disabled(RECOVERY)).toBeTrue();
      expect(disabled(NEW_LINK)).toBeTrue();
    });

    it('asks for no link while one is shown, and again once the dialog is closed', async () => {
      await press(NEW_LINK);
      await press(RECOVERY);
      await invite('second@example.com');

      expect(links()).toEqual([['createInvite', 'kim@example.com']]);
      expect(dialog().querySelector('h2')?.textContent?.trim()).toBe('Invite link for kim@example.com');

      await press('Close link');
      expect(disabled(RECOVERY)).toBeFalse();
      expect(disabled('Create invite link')).toBeFalse();
      await press(RECOVERY);
      expect(links().at(-1)).toEqual(['createRecovery', 'member-1']);
    });

    it('shows a failure in that row, leaves the list and takes a second try', async () => {
      api.fail('unreachable');
      const before = listReads();

      await press(NEW_LINK);

      expect(alertIn('kim@example.com')).toBe(FAILED);
      expect(alertIn('Pixel_Pete')).toBeUndefined();
      expect(rows().length).toBe(3);
      expect(listReads()).toBe(before);
      expect(dialog().open).toBeFalse();

      api.answer();
      await press(NEW_LINK);
      expect(alertIn('kim@example.com')).toBeUndefined();
      expect(dialog().open).toBeTrue();
    });

    it('says that an invited person has joined meanwhile and reads the lists again', async () => {
      api.fail('alreadyMember');
      const before = listReads();

      await press(NEW_LINK);

      expect(alertIn('kim@example.com')).toBe(JOINED);
      expect(listReads()).toBe(before + 1);
    });

    it('asks for the session again when the admin is refused', async () => {
      api.fail('notAdmin');

      await press(RECOVERY);

      expect(session.refreshCalls).toBe(1);
    });

    it('puts the focus back on the button of the row after the link dialog', async () => {
      await press(NEW_LINK);
      expect(document.activeElement).toBe(button('Copy link'));

      await press('Close link');

      expect(document.activeElement).toBe(button(NEW_LINK));
    });

    it('puts the focus on the heading if the row is gone after the link dialog', async () => {
      api.answerAccounts([EXAMPLE_ADMIN, MEMBER]);
      await press(NEW_LINK);

      await press('Close link');

      expect(document.activeElement).toBe(heading('Open invites'));
    });

    it('puts the focus on the name if the person is a member by then', async () => {
      api.answerAccounts([EXAMPLE_ADMIN, account({ userId: 'invite-1', pseudonym: 'Kim' }), MEMBER]);
      await press(NEW_LINK);

      await press('Close link');

      expect(document.activeElement).toBe(row('Kim').querySelector('.name'));
    });

    it('asks before removing an invite, and keeping it returns to the button', async () => {
      await press(REMOVE);

      expect(removeDialog().open).toBeTrue();
      expect(removeDialog().querySelector('h2')?.textContent?.trim()).toBe(
        'Remove the invite for kim@example.com?',
      );
      expect(document.activeElement).toBe(button('Keep invite'));

      await press('Keep invite');
      expect(removeDialog().open).toBeFalse();
      expect(api.calls.filter(([method]) => method === 'removeInvite')).toEqual([]);
      expect(document.activeElement).toBe(button(REMOVE));
    });

    it('removes the invite, announces it and goes to the heading', async () => {
      const line = announcer();
      expect(line.textContent).toBe('');
      await press(REMOVE);
      api.answerAccounts([EXAMPLE_ADMIN, MEMBER]);

      await press('Remove invite');

      expect(api.calls).toContain(['removeInvite', 'invite-1']);
      expect(removeDialog().open).toBeFalse();
      expect(rows().length).toBe(2);
      expect(announcer()).toBe(line);
      expect(line.textContent?.trim()).toBe('Invite for kim@example.com removed.');
      expect(document.activeElement).toBe(heading('Open invites'));
    });

    it('announces a removal that is confirmed after the dialog was closed, without moving the focus', async () => {
      const confirm = api.holdChange();
      await press(REMOVE);
      await press('Remove invite');
      await press('Keep invite');

      confirm();
      await settle();

      expect(announcer().textContent?.trim()).toBe('Invite for kim@example.com removed.');
      expect(document.activeElement).toBe(button(REMOVE));
    });

    it('removes nothing if the person has joined meanwhile, and shows them after closing', async () => {
      api.failChange('alreadyJoined');
      api.answerAccounts([EXAMPLE_ADMIN, account({ userId: 'invite-1', pseudonym: 'Kim' }), MEMBER]);
      await press(REMOVE);

      await press('Remove invite');
      expect(removeDialog().textContent).toContain(JOINED);

      await press('Keep invite');
      expect(announcer().textContent).toBe('');
      expect(document.activeElement).toBe(row('Kim').querySelector('.name'));
    });

    const SUSPEND = 'Suspend member Pixel_Pete';
    const REINSTATE = 'Reinstate member Pixel_Pete';
    const SUSPENDED = account({ suspendedAt: new Date(2026, 11, 28), suspensionReason: 'Spam' });

    async function giveReason(reason: string) {
      const input = element.querySelector<HTMLInputElement>('app-suspend-dialog input')!;
      input.value = reason;
      input.dispatchEvent(new Event('input'));
      await settle();
    }

    it('suspends with a reason, shows it in the row and goes to the name', async () => {
      await press(SUSPEND);
      await giveReason('Spam');
      api.answerAccounts([EXAMPLE_ADMIN, EXAMPLE_INVITE, SUSPENDED]);

      await press('Suspend member');

      expect(api.calls).toContain(['suspend', 'member-1', 'Spam']);
      expect(element.querySelector('app-suspend-dialog dialog[open]')).toBeNull();
      expect(row('Pixel_Pete').querySelector('.reason')?.textContent?.trim()).toBe('Reason: Spam');
      expect(announcer().textContent?.trim()).toBe('Pixel_Pete is suspended.');
      expect(document.activeElement).toBe(row('Pixel_Pete').querySelector('.name'));
    });

    it('keeps the list until the server confirms a suspension', async () => {
      api.failChange('unreachable');
      const before = listReads();
      await press(SUSPEND);
      await giveReason('Spam');

      await press('Suspend member');

      expect(button(SUSPEND)).toBeDefined();
      expect(listReads()).toBe(before);
      expect(announcer().textContent).toBe('');
    });

    it('returns to the button when the member stays active', async () => {
      await press(SUSPEND);

      await press('Keep member active');

      expect(document.activeElement).toBe(button(SUSPEND));
    });

    it('reinstates, announces it and goes to the name', async () => {
      api.answerAccounts([EXAMPLE_ADMIN, SUSPENDED]);
      await reopen();
      await press(REINSTATE);
      expect(document.activeElement).toBe(button('Keep suspension'));
      api.answerAccounts([EXAMPLE_ADMIN, MEMBER]);

      await press('Reinstate member');

      expect(api.calls).toContain(['reinstate', 'member-1']);
      expect(row('Pixel_Pete').querySelector('.reason')).toBeNull();
      expect(announcer().textContent?.trim()).toBe('Pixel_Pete is active again.');
      expect(document.activeElement).toBe(row('Pixel_Pete').querySelector('.name'));
    });

    it('reads the lists again if the member is gone', async () => {
      api.failChange('noSuchMember');
      const before = listReads();
      await press(SUSPEND);
      await giveReason('Spam');

      await press('Suspend member');

      expect(listReads()).toBe(before + 1);
    });
  });
});
