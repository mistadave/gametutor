import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { SessionService, SessionState, SessionStatus } from '@core/session.service';
import { FakeSessionService } from '@core/session.testing';
import { ShellMessages } from '@core/shell-messages.service';
import { AccountApi } from '../../data/account.api';
import { FakeAccountApi } from '../../data/account.testing';
import { JoinPageComponent } from './join-page.component';

const LINK = '/join#token_hash=secret-hash&type=invite';

describe('JoinPageComponent', () => {
  let fake: FakeAccountApi;
  let session: FakeSessionService;
  let harness: RouterTestingHarness;
  let element: HTMLElement;

  beforeEach(async () => {
    fake = new FakeAccountApi();
    session = new FakeSessionService();
    TestBed.configureTestingModule({
      providers: [
        { provide: AccountApi, useValue: fake },
        { provide: SessionService, useValue: session },
        provideRouter([
          { path: 'join', component: JoinPageComponent },
          { path: 'games', children: [] },
        ]),
      ],
    });
    harness = await RouterTestingHarness.create();
    element = harness.fixture.nativeElement;
    document.body.appendChild(element);
  });

  afterEach(() => element.remove());

  async function settle() {
    await new Promise((done) => setTimeout(done));
    harness.detectChanges();
  }
  async function open(url: string) {
    await harness.navigateByUrl(url);
    await settle();
  }
  const heading = () => element.querySelector('h1')!.textContent!.trim();
  const button = () => element.querySelector('button')!;
  async function accept() {
    button().click();
    await settle();
  }

  it('shows step 1 and calls nothing when opened', async () => {
    await open(LINK);

    expect(heading()).toBe("You're invited");
    expect(element.textContent).toContain('An invite link works once and is valid for 24 hours.');
    expect(button().textContent!.trim()).toBe('Accept invitation');
    expect(fake.calls).toEqual([]);
    expect(element.outerHTML).not.toContain('secret-hash');
  });

  it('calls once, however often the button is pressed', async () => {
    fake.wait('acceptLink');
    await open(LINK);
    await accept();
    await accept();

    expect(button().textContent!.trim()).toBe('Checking link…');
    expect(button().getAttribute('aria-disabled')).toBe('true');
    expect(fake.calls).toEqual([['acceptLink', 'secret-hash', 'invite']]);
  });

  it('shows step 2 with the focus on its heading and takes the token out of the address', async () => {
    await open(LINK);
    await accept();

    expect(heading()).toBe('Create your account');
    expect(document.activeElement).toBe(element.querySelector('h1'));
    expect(TestBed.inject(Router).url).toBe('/join');
    expect(element.outerHTML).not.toContain('secret-hash');
  });

  it('explains a dead link and moves the focus to the message; a new link starts again', async () => {
    fake.fail('acceptLink', 'linkDead');
    await open(LINK);
    await accept();

    expect(heading()).toBe('This invite link no longer works');
    expect(document.activeElement).toBe(element.querySelector('h1'));
    const box = element.querySelector('app-status-message')!;
    expect(box.getAttribute('role')).toBe('status');
    expect(box.querySelector('a')!.textContent!.trim()).toBe('Back to games');

    await open('/join#token_hash=next-hash&type=invite');
    expect(heading()).toBe("You're invited");
  });

  it('allows a retry when the server is silent, which may find the link dead', async () => {
    fake.fail('acceptLink', 'unreachable');
    await open(LINK);
    await accept();

    expect(element.querySelector('[role="alert"]')!.textContent).toContain('The server is not responding.');
    expect(button().textContent!.trim()).toBe('Accept invitation');

    fake.fail('acceptLink', 'linkDead');
    await accept();
    expect(heading()).toBe('This invite link no longer works');
  });

  it('asks to wait after too many attempts with the link', async () => {
    fake.fail('acceptLink', 'tooMany');
    await open(LINK);
    await accept();

    expect(element.querySelector('[role="alert"]')!.textContent!.trim()).toBe(
      'Too many attempts. Wait a few minutes and try again.',
    );

    fake.fail('acceptLink', 'unreachable');
    await accept();
    expect(element.querySelector('[role="alert"]')!.textContent).toContain('The server is not responding.');
  });

  for (const url of ['/join', '/join#token_hash=a&type=signup', '/join#token_hash=&type=invite']) {
    it(`calls the link of ${url} incomplete`, async () => {
      await open(url);

      expect(heading()).toBe('This link is incomplete');
      expect(element.textContent).toContain('Open the link exactly as the admin sent it.');
      expect(fake.calls).toEqual([]);
    });
  }

  it('sends the link of a joined account to the catalogue', async () => {
    fake.answer({ email: 'kim@example.com', joined: true });
    await open(LINK);
    await accept();

    expect(TestBed.inject(Router).url).toBe('/games');
  });

  it('refreshes the session and queues a welcome notice after joining', async () => {
    await open(LINK);
    await accept();
    for (const [name, value] of [['Pseudonym', 'Alex'], ['Password', 'fixture password']]) {
      const field = [...element.querySelectorAll('label')].find((label) => label.textContent?.trim() === name);
      const input = field?.control as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }
    const agreement = [...element.querySelectorAll('label')]
      .find((label) => label.textContent?.trim() === 'I accept the user guidelines');
    agreement?.click();
    await accept();

    expect(session.refreshCalls).toBeGreaterThan(0);
    expect(TestBed.inject(Router).url).toBe('/games');
    const messages = TestBed.inject(ShellMessages);
    messages.pageOpened();
    expect(messages.notice()).toBe('Welcome, Alex. You are signed in.');
  });

  const signedIn = (status: SessionStatus): SessionState => status === 'detailsUnavailable'
    ? { status }
    : { status, userId: 'u1', email: 'sam@example.com', pseudonym: status === 'joining' ? undefined : 'Sam' };
  async function become(status: SessionStatus) {
    session.set(signedIn(status));
    await settle();
  }
  function fill(name: string, value: string) {
    const label = [...element.querySelectorAll('label')].find((entry) => entry.textContent?.trim() === name);
    const input = label?.control as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }
  async function join() {
    fill('Pseudonym', 'Alex');
    fill('Password', 'fixture password');
    [...element.querySelectorAll('label')]
      .find((label) => label.textContent?.trim() === 'I accept the user guidelines')?.click();
    await accept();
  }
  const emailField = () => [...element.querySelectorAll('input')].find((input) => input.type === 'email');

  for (const url of [LINK, '/join']) {
    it(`waits for the session check before it shows anything at ${url.split('#')[0]} ${url === LINK ? 'with' : 'without'} a token`, async () => {
      session.set({ status: 'unknown' });
      await open(url);

      expect(element.textContent).toContain('Checking your sign-in…');
      expect(element.querySelector('h1, button')).toBeNull();
      expect(fake.calls).toEqual([]);
    });
  }

  it('shows step 1 to somebody who has not finished joining and opens a link', async () => {
    session.set(signedIn('joining'));
    await open(LINK);

    expect(heading()).toBe("You're invited");
    expect(fake.calls).toEqual([]);
  });

  it('leads that person to step 2 of their session, also over a link that turns out dead', async () => {
    // AccountApi answers a dead link with the session that exists.
    fake.answer({ email: 'sam@example.com', joined: false });
    session.set(signedIn('joining'));
    await open(LINK);
    await accept();

    expect(heading()).toBe('Create your account');
    expect(emailField()!.value).toBe('sam@example.com');
  });

  it('continues at the form without a token, with the address of the session', async () => {
    session.set(signedIn('joining'));
    await open('/join');

    expect(heading()).toBe('Create your account');
    expect(emailField()!.value).toBe('sam@example.com');
    expect(fake.calls).toEqual([]);
  });

  async function unloaded() {
    session.set(signedIn('detailsUnavailable'));
    await open('/join');
  }

  it('claims nothing without a token while the account cannot be loaded, and offers a reload', async () => {
    await unloaded();

    expect(heading()).toBe("Your account can't be loaded");
    expect(element.querySelector('app-status-message')!.getAttribute('role')).toBe('alert');
    expect(element.textContent).not.toContain('signed in');
    expect(button().textContent!.trim()).toBe('Reload account');
  });

  it('shows that it is checking while it reloads the account', async () => {
    await unloaded();
    spyOn(session, 'refresh').and.returnValue(new Promise<SessionState>(() => undefined));
    await accept();

    expect(element.textContent).toContain('Checking your sign-in…');
    expect(element.querySelector('button')).toBeNull();
  });

  for (const [status, expected] of [
    ['joining', 'Create your account'],
    ['member', 'You are already signed in'],
    ['signedOut', 'This link is incomplete'],
    ['detailsUnavailable', "Your account can't be loaded"],
  ] as const) {
    it(`continues after a reload that finds ${status}`, async () => {
      await unloaded();
      spyOn(session, 'refresh').and.callFake(async () => {
        session.set(signedIn(status));
        return session.state();
      });
      await accept();

      expect(heading()).toBe(expected);
    });
  }

  for (const status of ['member', 'suspended', 'admin', 'detailsUnavailable'] as const) {
    const who = status === 'detailsUnavailable' ? 'You are signed in.' : 'You are signed in as Sam.';

    it(`asks a signed-in account (${status}) to sign out and leaves the token unused`, async () => {
      session.set(signedIn(status));
      await open(LINK);

      expect(heading()).toBe('Sign out to use this link');
      expect(element.textContent).toContain(who);
      expect(button().textContent!.trim()).toBe('Sign out and continue');
      expect(TestBed.inject(Router).url).toBe(LINK);
      expect(fake.calls).toEqual([]);
    });

  }

  for (const status of ['member', 'suspended', 'admin'] as const) {
    it(`tells a signed-in account (${status}) without a token that it is signed in`, async () => {
      session.set(signedIn(status));
      await open('/join');

      expect(heading()).toBe('You are already signed in');
      expect(element.querySelector('button')).toBeNull();
    });
  }

  it('signs out and continues with the same link, which then works', async () => {
    session.set(signedIn('member'));
    await open(LINK);
    await accept();

    expect(session.signOutCalls).toBe(1);
    expect(TestBed.inject(Router).url).toBe(LINK);
    expect(heading()).toBe("You're invited");
    expect(document.activeElement).toBe(element.querySelector('h1'));
    expect(fake.calls).toEqual([]);

    await accept();
    expect(fake.calls).toEqual([['acceptLink', 'secret-hash', 'invite']]);
    expect(heading()).toBe('Create your account');
  });

  it('keeps showing the link step while the link is checked, whatever the session does', async () => {
    fake.wait('acceptLink');
    await open(LINK);
    await accept();
    await become('member');

    expect(heading()).toBe("You're invited");
    expect(button().textContent!.trim()).toBe('Checking link…');
  });

  it('keeps the form until the page is left, although joining makes a member', async () => {
    session.set(signedIn('joining'));
    await open('/join');
    spyOn(session, 'refresh').and.callFake(async () => {
      session.set(signedIn('member'));
      return session.state();
    });
    spyOn(TestBed.inject(Router), 'navigate').and.returnValue(new Promise<boolean>(() => undefined));
    await join();

    expect(session.state().status).toBe('member');
    expect(heading()).toBe('Create your account');
  });

  it('starts over after a sign-out on the form', async () => {
    await open(LINK);
    await accept();
    await become('joining');
    await become('signedOut');

    expect(heading()).toBe('This link is incomplete');
  });

  it('follows the session again when the address loses a link that was not accepted', async () => {
    session.set(signedIn('joining'));
    fake.fail('acceptLink', 'unreachable');
    await open(LINK);
    await accept();
    await open('/join');

    expect(heading()).toBe('Create your account');
  });

  it('announces who is signed in when the link belongs to a joined account', async () => {
    fake.answer({ email: 'kim@example.com', joined: true });
    spyOn(session, 'refresh').and.callFake(async () => {
      session.set(signedIn('member'));
      return session.state();
    });
    await open(LINK);
    await accept();

    expect(TestBed.inject(Router).url).toBe('/games');
    expect(TestBed.inject(ShellMessages).announcement()).toBe('You are signed in as Sam.');
  });
});
