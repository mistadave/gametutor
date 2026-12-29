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

  for (const url of ['/join', '/join#token_hash=a&type=signup', '/join#token_hash=&type=invite']) {
    it(`calls the link of ${url} incomplete`, async () => {
      await open(url);

      expect(heading()).toBe('This link is incomplete');
      expect(element.textContent).toContain('Open the link exactly as the admin sent it.');
      expect(fake.calls).toEqual([]);
    });
  }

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
  const emailField = () => [...element.querySelectorAll('input')].find((input) => input.type === 'email');

  it('leads that person to step 2 with the address that the link check answers', async () => {
    fake.answer({ email: 'sam@example.com', joined: false });
    session.set(signedIn('joining'));
    await open(LINK);
    await accept();

    expect(heading()).toBe('Create your account');
    expect(emailField()!.value).toBe('sam@example.com');
  });

  for (const status of ['member', 'detailsUnavailable'] as const) {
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
});
