import { Account, joinedMembers, linkExpired, linkValidUntil, openInvites } from './account';
import { account } from '../data/members.testing';

const ids = (accounts: Account[]) => accounts.map((entry) => entry.userId);

function invite(userId: string, sent: Date | null, email = `${userId}@example.com`): Account {
  return account({ userId, email, pseudonym: null, joinedAt: null, linkSentAt: sent });
}

function member(userId: string, pseudonym: string): Account {
  return account({ userId, pseudonym });
}

describe('openInvites', () => {
  const earlier = new Date(2026, 11, 27, 10, 0);
  const later = new Date(2026, 11, 28, 10, 0);

  it('lists accounts that have not joined, newest link first', () => {
    const accounts = [invite('old', earlier), member('m', 'Dora'), invite('none', null), invite('new', later)];

    expect(ids(openInvites(accounts))).toEqual(['new', 'old', 'none']);
  });

  it('orders equal link times by email address, whatever order they come in', () => {
    const accounts = [invite('2', later, 'bea@example.com'), invite('1', later, 'al@example.com')];

    expect(ids(openInvites(accounts))).toEqual(['1', '2']);
    expect(ids(openInvites(accounts.reverse()))).toEqual(['1', '2']);
  });
});

describe('joinedMembers', () => {
  it('lists joined accounts by pseudonym, ignoring case and accents', () => {
    const accounts = [
      member('5', 'Fritz'),
      invite('x', null),
      member('4', 'Émile'),
      member('3', 'Dora'),
      member('2', 'Bob'),
      member('1', 'anna'),
    ];

    expect(joinedMembers(accounts).map((entry) => entry.pseudonym)).toEqual(['anna', 'Bob', 'Dora', 'Émile', 'Fritz']);
  });

  it('orders equal names by user id, whatever order they come in', () => {
    const accounts = [member('b', 'Émile'), member('a', 'emile')];

    expect(ids(joinedMembers(accounts))).toEqual(['a', 'b']);
    expect(ids(joinedMembers(accounts.reverse()))).toEqual(['a', 'b']);
  });
});

describe('the link of an account', () => {
  const sent = new Date(2026, 11, 27, 14, 30);
  const open = invite('a', sent);

  it('is valid for 24 hours', () => {
    expect(linkValidUntil(open)).toEqual(new Date(sent.getTime() + 24 * 3_600_000));
    expect(linkValidUntil(invite('b', null))).toBeNull();
  });

  it('is still open one second before the 24 hours are over', () => {
    expect(linkExpired(open, new Date(sent.getTime() + 24 * 3_600_000 - 1000))).toBeFalse();
  });

  it('has expired from exactly 24 hours on, and without a link', () => {
    expect(linkExpired(open, new Date(sent.getTime() + 24 * 3_600_000))).toBeTrue();
    expect(linkExpired(invite('b', null), sent)).toBeTrue();
  });
});
