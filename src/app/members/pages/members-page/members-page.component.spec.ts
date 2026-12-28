import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SessionService } from '@core/session.service';
import { FakeSessionService } from '@core/session.testing';
import { MembersApi } from '../../data/members.api';
import { EXAMPLE_LINK, FakeMembersApi } from '../../data/members.testing';
import { MembersPageComponent } from './members-page.component';

describe('MembersPageComponent', () => {
  let fixture: ComponentFixture<MembersPageComponent>;
  let element: HTMLElement;
  let api: FakeMembersApi;

  beforeEach(() => {
    api = new FakeMembersApi();
    TestBed.configureTestingModule({
      providers: [
        { provide: MembersApi, useValue: api },
        { provide: SessionService, useValue: new FakeSessionService() },
      ],
    });
    fixture = TestBed.createComponent(MembersPageComponent);
    element = fixture.nativeElement;
    document.body.appendChild(element);
    fixture.detectChanges();
  });

  afterEach(() => element.remove());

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
});
