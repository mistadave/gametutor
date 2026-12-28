import { ComponentFixture, TestBed } from '@angular/core/testing';

import { account, EXAMPLE_ADMIN } from '../../data/members.testing';
import { Account } from '../../model/account';
import { AccountRowComponent } from './account-row.component';

const NOW = new Date(2026, 11, 28, 12, 0);

function invite(linkSentAt: Date): Account {
  return account({ email: 'kim@example.com', pseudonym: null, joinedAt: null, linkSentAt });
}

describe('AccountRowComponent', () => {
  let fixture: ComponentFixture<AccountRowComponent>;
  let element: HTMLElement;

  function show(shown: Account, own = false) {
    jasmine.clock().install();
    try {
      jasmine.clock().mockDate(NOW);
      fixture = TestBed.createComponent(AccountRowComponent);
      element = fixture.nativeElement;
      fixture.componentRef.setInput('account', shown);
      fixture.componentRef.setInput('own', own);
      fixture.detectChanges();
    } finally {
      jasmine.clock().uninstall();
    }
  }

  const plain = (node: Element | null) => node?.textContent?.replace(/\s+/g, ' ').trim();
  const text = (selector: string) => plain(element.querySelector(selector));
  const tags = () => [...element.querySelectorAll('app-tag')].map(plain);
  const actions = () => [...element.querySelectorAll('button')].map(plain);
  const datetime = () => element.querySelector('time')?.getAttribute('datetime');

  it('shows an open invite within 24 hours', () => {
    show(invite(new Date(2026, 11, 27, 14, 30)));

    expect(text('.name')).toBe('kim@example.com');
    expect(text('.email')).toBeUndefined();
    expect(tags()).toEqual(['Invite open']);
    expect(text('.date')).toBe('Link valid until 28 Dec 2026, 14:30');
    expect(datetime()).toBe(new Date(2026, 11, 28, 14, 30).toISOString());
    expect(actions()).toEqual(['New invite link for kim@example.com', 'Remove invite for kim@example.com']);
  });

  it('shows an older invite as expired', () => {
    show(invite(new Date(2026, 11, 27, 12, 0)));

    expect(tags()).toEqual(['Invite expired']);
    expect(text('.date')).toBe('Link expired 28 Dec 2026, 12:00');
    expect(actions()).toEqual(['New invite link for kim@example.com', 'Remove invite for kim@example.com']);
  });

  it('marks an open invite that makes an admin', () => {
    show({ ...invite(new Date(2026, 11, 28, 9, 0)), role: 'admin' });

    expect(tags()).toEqual(['Admin', 'Invite open']);
  });

  it('shows an active member with pseudonym, email and date of joining', () => {
    show(account({ joinedAt: new Date(2026, 11, 20, 9, 0) }));

    expect(text('.name')).toBe('Pixel_Pete');
    expect(text('.email')).toBe('pete@example.com');
    expect(tags()).toEqual(['Active']);
    expect(text('.date')).toBe('Joined 20 Dec 2026');
    expect(datetime()).toBe(new Date(2026, 11, 20, 9, 0).toISOString());
    expect(text('.reason')).toBeUndefined();
    expect(actions()).toEqual(['Create recovery link for Pixel_Pete', 'Suspend member Pixel_Pete']);
  });

  it('shows a suspended member with date and reason', () => {
    show(account({ suspendedAt: new Date(2026, 11, 27, 9, 0), suspensionReason: 'Spam in the chat' }));

    expect(tags()).toEqual(['Suspended']);
    expect(text('.date')).toBe('Suspended 27 Dec 2026');
    expect(text('.reason')).toBe('Reason: Spam in the chat');
    expect(actions()).toEqual(['Create recovery link for Pixel_Pete', 'Reinstate member Pixel_Pete']);
  });

  it('shows the own row of the admin without any action', () => {
    show(EXAMPLE_ADMIN, true);

    expect(text('.name')).toBe('Chief');
    expect(text('.email')).toBe('chief@example.com');
    expect(tags()).toEqual(['Admin', 'You', 'Active']);
    expect(text('.date')).toBe('Joined 20 Dec 2026');
    expect(actions()).toEqual([]);
  });

  it('offers no suspension for another admin', () => {
    show(EXAMPLE_ADMIN);

    expect(tags()).toEqual(['Admin', 'Active']);
    expect(actions()).toEqual(['Create recovery link for Chief']);
  });

  it('hides the person from the eyes, not from the name of a button', () => {
    show(account());

    const hidden = [...element.querySelectorAll('button .visually-hidden')].map(plain);
    expect(hidden).toEqual(['for Pixel_Pete', 'Pixel_Pete']);
  });

  it('shows markup in names, addresses and reasons as text', () => {
    const markup = '<img src=x>';
    show(account({ pseudonym: markup, email: markup, suspendedAt: NOW, suspensionReason: markup }));

    expect(text('.name')).toBe(markup);
    expect(text('.email')).toBe(markup);
    expect(text('.reason')).toBe(`Reason: ${markup}`);
    expect(element.querySelector('img')).toBeNull();
  });

  const press = (name: string) =>
    [...element.querySelectorAll('button')].find((b) => plain(b) === name)!.click();

  it('reports the picked action of an invite', () => {
    show(invite(new Date(2026, 11, 28, 9, 0)));
    const picked: string[] = [];
    fixture.componentInstance.picked.subscribe((action) => picked.push(action));

    press('New invite link for kim@example.com');
    press('Remove invite for kim@example.com');

    expect(picked).toEqual(['link', 'remove']);
  });

  it('reports the recovery link of a member as picked', () => {
    show(account());
    const picked: string[] = [];
    fixture.componentInstance.picked.subscribe((action) => picked.push(action));

    press('Create recovery link for Pixel_Pete');

    expect(picked).toEqual(['link']);
  });

  it('says on its button that a link is being created', () => {
    show(account());
    fixture.componentRef.setInput('working', true);
    fixture.detectChanges();

    const button = element.querySelector('button')!;
    expect(plain(button)).toBe('Creating link… for Pixel_Pete');
    expect(button.getAttribute('aria-disabled')).toBe('true');
  });

  it('shows why an action of the row failed', () => {
    show(account());
    expect(element.querySelector('[role="alert"]')).toBeNull();

    fixture.componentRef.setInput('problem', 'That did not work.');
    fixture.detectChanges();

    expect(text('[role="alert"]')).toBe('That did not work.');
  });

  it('reports suspending and reinstating as picked', () => {
    show(account());
    const picked: string[] = [];
    fixture.componentInstance.picked.subscribe((action) => picked.push(action));
    press('Suspend member Pixel_Pete');
    fixture.componentRef.setInput('account', account({ suspendedAt: NOW, suspensionReason: 'Spam' }));
    fixture.detectChanges();
    press('Reinstate member Pixel_Pete');

    expect(picked).toEqual(['suspend', 'reinstate']);
  });
});
