import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { SessionService, SessionState, SessionStatus } from '@core/session.service';
import { FakeSessionService } from '@core/session.testing';
import { ShellMessages } from '@core/shell-messages.service';
import { AccountApi } from '../../data/account.api';
import { FakeAccountApi } from '../../data/account.testing';
import { NewPasswordPageComponent } from './new-password-page.component';

const LINK = '/new-password#token_hash=secret-hash&type=recovery';

describe('NewPasswordPageComponent', () => {
  let fake: FakeAccountApi;
  let session: FakeSessionService;
  let harness: RouterTestingHarness;
  let element: HTMLElement;

  beforeEach(async () => {
    fake = new FakeAccountApi();
    fake.answer({ email: 'sam@example.com', joined: true });
    session = new FakeSessionService();
    TestBed.configureTestingModule({
      providers: [
        { provide: AccountApi, useValue: fake },
        { provide: SessionService, useValue: session },
        provideRouter([
          { path: 'new-password', component: NewPasswordPageComponent },
          { path: 'join', children: [] },
          { path: 'games', children: [] },
        ]),
      ],
    });
    harness = await RouterTestingHarness.create();
    element = harness.fixture.nativeElement;
    document.body.appendChild(element);
  });

  afterEach(() => element.remove());

  const signedIn = (status: SessionStatus, userId = 'u1'): SessionState => status === 'detailsUnavailable'
    ? { status }
    : { status, userId, email: 'sam@example.com', pseudonym: status === 'joining' ? undefined : 'Sam' };

  /** The link signs its account in, which the session learns when it is asked. */
  function signsIn(status: SessionStatus = 'member') {
    spyOn(session, 'refresh').and.callFake(async () => {
      session.set(signedIn(status));
      return session.state();
    });
  }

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
  const submit = () => element.querySelector('button[type="submit"]') as HTMLButtonElement;
  async function press(target = button()) {
    target.click();
    await settle();
  }
  const url = () => TestBed.inject(Router).url;
  const field = (name: string) => [...element.querySelectorAll('label')]
    .find((label) => label.textContent?.trim() === name)?.control as HTMLInputElement;
  async function type(value: string) {
    const input = field('New password');
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await settle();
  }
  async function toForm() {
    signsIn();
    await open(LINK);
    await press();
  }
  async function save(password = 'a new password') {
    await type(password);
    await press(submit());
  }

  it('shows step 1 and calls nothing when opened', async () => {
    await open(LINK);

    expect(heading()).toBe('Set a new password');
    expect(element.textContent).toContain('A recovery link works once and expires within 24 hours.');
    expect(button().textContent!.trim()).toBe('Continue to new password');
    expect(fake.calls).toEqual([]);
    expect(element.outerHTML).not.toContain('secret-hash');
  });

  it('checks the link once, however often the button is pressed', async () => {
    fake.wait('acceptLink');
    await open(LINK);
    await press();
    await press();

    expect(button().textContent!.trim()).toBe('Checking link…');
    expect(button().getAttribute('aria-disabled')).toBe('true');
    expect(fake.calls).toEqual([['acceptLink', 'secret-hash', 'recovery']]);
  });

  it('shows step 2 with the address of the account and takes the token out of the address', async () => {
    await toForm();

    expect(heading()).toBe('Choose a new password');
    expect(document.activeElement).toBe(element.querySelector('h1'));
    expect(field('Email').value).toBe('sam@example.com');
    expect(field('Email').readOnly).toBeTrue();
    expect(field('Email').getAttribute('autocomplete')).toBe('username');
    expect(field('New password').getAttribute('autocomplete')).toBe('new-password');
    expect(field('New password').type).toBe('password');
    expect(element.textContent).toContain('At least 10 characters.');
    expect(url()).toBe('/new-password');
    expect(session.passwordPending()).toBeTrue();
  });

  it('saves the password, forgets the mark and says so on the catalogue', async () => {
    await toForm();
    await save();

    expect(fake.calls.at(-1)).toEqual(['setPassword', 'a new password']);
    expect(url()).toBe('/games');
    expect(session.passwordPending()).toBeFalse();
    const messages = TestBed.inject(ShellMessages);
    messages.pageOpened();
    expect(messages.notice()).toBe('Your password is saved. You are signed in.');
  });

  it('shows the form again after a reload, and asks for a new link once saved', async () => {
    session.set(signedIn('member'));
    session.markPasswordPending();
    await open('/new-password');

    expect(heading()).toBe('Choose a new password');
    expect(field('Email').value).toBe('sam@example.com');

    await save();
    await open('/new-password');
    expect(heading()).toBe('You need a recovery link');
    expect(element.textContent).toContain('Ask the admin for one.');
  });

  it('does not show the form to another person because of an old mark', async () => {
    session.set(signedIn('member'));
    session.markPasswordPending();
    session.set(signedIn('member', 'u2'));
    await open('/new-password');

    expect(heading()).toBe('You need a recovery link');
  });

  it('calls an address without token incomplete', async () => {
    await open('/new-password');

    expect(heading()).toBe('This link is incomplete');
  });

  for (const status of ['member', 'detailsUnavailable'] as const) {
    it(`asks a signed-in account (${status}) to sign out and leaves the token unused`, async () => {
      session.set(signedIn(status));
      await open(LINK);

      expect(heading()).toBe('Sign out to use this link');
      expect(url()).toBe(LINK);
      expect(fake.calls).toEqual([]);
    });

  }

  it('leads somebody who has not finished joining to the join page', async () => {
    session.set(signedIn('joining'));
    await open('/new-password');

    expect(url()).toBe('/join');
  });

  it('explains a dead link and moves the focus to the message', async () => {
    fake.fail('acceptLink', 'linkDead');
    await open(LINK);
    await press();

    expect(heading()).toBe('This recovery link no longer works');
    expect(document.activeElement).toBe(element.querySelector('h1'));
  });

  it('refuses an empty password at the focused field and sends nothing', async () => {
    await toForm();
    await press(submit());

    expect(element.textContent).toContain('Enter your password.');
    expect(document.activeElement).toBe(field('New password'));
    expect(field('New password').getAttribute('aria-invalid')).toBe('true');
    expect(fake.calls.length).toBe(1);
  });

  it('calls the link dead if its session is gone when saving', async () => {
    await toForm();
    fake.fail('setPassword', 'linkDead');
    await save();

    expect(heading()).toBe('This recovery link no longer works');
  });
});
