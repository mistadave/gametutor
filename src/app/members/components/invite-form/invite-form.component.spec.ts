import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SessionService } from '@core/session.service';
import { FakeSessionService } from '@core/session.testing';
import { CreatedLink, MembersApi } from '../../data/members.api';
import { EXAMPLE_LINK, FakeMembersApi } from '../../data/members.testing';
import { InviteFormComponent } from './invite-form.component';

const NOT_AN_ADDRESS = 'Enter a valid email address, like name@example.com.';

describe('InviteFormComponent', () => {
  let fixture: ComponentFixture<InviteFormComponent>;
  let element: HTMLElement;
  let api: FakeMembersApi;
  let session: FakeSessionService;
  let created: { email: string; link: CreatedLink }[];

  beforeEach(() => {
    api = new FakeMembersApi();
    session = new FakeSessionService();
    TestBed.configureTestingModule({
      providers: [
        { provide: MembersApi, useValue: api },
        { provide: SessionService, useValue: session },
      ],
    });
    fixture = TestBed.createComponent(InviteFormComponent);
    element = fixture.nativeElement;
    document.body.appendChild(element);
    created = [];
    fixture.componentInstance.created.subscribe((value) => created.push(value));
    fixture.detectChanges();
  });

  afterEach(() => element.remove());

  const field = () => element.querySelector('input')!;
  const button = () => element.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const fieldError = () => element.querySelector('.error')?.textContent?.trim();
  const formError = () => element.querySelector('[role="alert"]')?.textContent?.trim();

  async function settle() {
    await new Promise((done) => setTimeout(done));
    fixture.detectChanges();
  }

  async function invite(email: string) {
    field().value = email;
    field().dispatchEvent(new Event('input'));
    // As in the running app, where the page is rendered again between typing and pressing.
    fixture.detectChanges();
    button().click();
    await settle();
  }

  it('asks for an address and says that no email is sent', () => {
    expect(element.querySelector('label')?.textContent?.trim()).toBe('Email');
    expect(field().type).toBe('email');
    expect(field().autocomplete).toBe('off');
    expect(field().getAttribute('autocapitalize')).toBe('none');
    expect(element.querySelector('.hint')?.textContent?.trim()).toBe(
      'No email is sent. You copy the link and send it yourself.',
    );
    expect(button().textContent?.trim()).toBe('Create invite link');
  });

  for (const [name, value] of [['an empty', ''], ['an invalid', 'kim@example']]) {
    it(`shows its error at the field for ${name} address, focuses it and sends nothing`, async () => {
      await invite(value);

      expect(fieldError()).toBe(NOT_AN_ADDRESS);
      expect(document.activeElement).toBe(field());
      expect(api.calls).toEqual([]);
    });
  }

  it('shows the pending label, keeps the value and ignores a second press', async () => {
    api.wait();
    await invite('kim@example.com');
    button().click();
    await settle();

    expect(button().textContent?.trim()).toBe('Creating link…');
    expect(button().getAttribute('aria-disabled')).toBe('true');
    expect(field().value).toBe('kim@example.com');
    expect(api.calls).toEqual([['createInvite', 'kim@example.com']]);
  });

  it('reports the link once, empties the field and shows no error', async () => {
    await invite('kim@example.com');

    expect(created).toEqual([{ email: 'kim@example.com', link: EXAMPLE_LINK }]);
    expect(field().value).toBe('');
    expect(fieldError()).toBeUndefined();
    expect(button().textContent?.trim()).toBe('Create invite link');
  });

  it('names an address that has a member at the field and points to the recovery link', async () => {
    api.fail('alreadyMember');
    await invite('kim@example.com');

    expect(fieldError()).toBe(
      'This address already has an account. Use "Create recovery link" in the member list.',
    );
    expect(document.activeElement).toBe(field());
    expect(field().value).toBe('kim@example.com');
    expect(created).toEqual([]);
  });

  it('shows the field error when the server refuses the address', async () => {
    api.fail('invalidRequest');
    await invite('kim@example.com');

    expect(fieldError()).toBe(NOT_AN_ADDRESS);
  });

  it('shows a failure above the button, keeps the address and allows another try', async () => {
    api.fail('unreachable');
    await invite('kim@example.com');

    expect(formError()).toBe(
      "That didn't work. The server is not responding. Check your connection and try again.",
    );
    expect(field().value).toBe('kim@example.com');
    expect(session.refreshCalls).toBe(0);

    api.answer();
    button().click();
    await settle();
    expect(formError()).toBeUndefined();
    expect(created.length).toBe(1);
  });

  it('asks for the session again when the server says this is not the admin', async () => {
    api.fail('notAdmin');
    await invite('kim@example.com');

    expect(session.refreshCalls).toBe(1);
    expect(created).toEqual([]);
  });

  it('takes the focus into its field when asked', () => {
    fixture.componentInstance.focus();

    expect(document.activeElement).toBe(field());
  });
});
