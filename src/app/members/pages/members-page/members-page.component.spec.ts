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

  async function settle() {
    fixture.detectChanges();
    await new Promise((done) => setTimeout(done, 20));
    fixture.detectChanges();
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
});
