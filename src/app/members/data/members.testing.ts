// Stands in for MembersApi in component tests. Import this from spec files only.
import { Account } from '../model/account';
import { CreatedLink, MembersError, MembersProblem } from './members.api';

export const EXAMPLE_LINK: CreatedLink = { tokenHash: 'example-token', type: 'invite', joined: false, earlier: false };

/** A joined member; `part` overrides what a test is about. */
export function account(part: Partial<Account> = {}): Account {
  return {
    userId: 'member-1',
    email: 'pete@example.com',
    pseudonym: 'Pixel_Pete',
    role: 'member',
    joinedAt: new Date(2026, 11, 20, 9, 0),
    linkSentAt: null,
    suspendedAt: null,
    suspensionReason: null,
    ...part,
  };
}

export const EXAMPLE_ADMIN = account({ userId: 'admin-1', email: 'chief@example.com', pseudonym: 'Chief', role: 'admin' });

/** An invite whose link was made an hour ago. */
export const EXAMPLE_INVITE = account({
  userId: 'invite-1',
  email: 'kim@example.com',
  pseudonym: null,
  joinedAt: null,
  linkSentAt: new Date(Date.now() - 3_600_000),
});

export class FakeMembersApi {
  /** The calls in order: method name, then its argument. */
  calls: string[][] = [];
  private outcome: () => Promise<CreatedLink> = () => Promise.resolve(EXAMPLE_LINK);

  /** The abort signal of the last list request. */
  listSignal?: AbortSignal;
  private list: () => Promise<Account[]> = () => Promise.resolve([]);

  answerAccounts(accounts: Account[]): void {
    this.list = () => Promise.resolve(accounts);
  }

  failAccounts(problem: MembersProblem = 'unreachable'): void {
    this.list = () => Promise.reject(new MembersError(problem));
  }

  /** The next list requests wait until the returned function answers them. */
  holdAccounts(): (accounts: Account[]) => void {
    let answer!: (accounts: Account[]) => void;
    const held = new Promise<Account[]>((resolve) => (answer = resolve));
    this.list = () => held;
    return answer;
  }

  listAccounts(abortSignal: AbortSignal): Promise<Account[]> {
    this.calls.push(['listAccounts']);
    this.listSignal = abortSignal;
    return this.list();
  }

  private change: () => Promise<void> = () => Promise.resolve();

  answerChange(): void {
    this.change = () => Promise.resolve();
  }

  failChange(problem: MembersProblem): void {
    this.change = () => Promise.reject(new MembersError(problem));
  }

  /** The next changes wait until the returned function confirms them. */
  holdChange(): () => void {
    let confirm!: () => void;
    const held = new Promise<void>((resolve) => (confirm = resolve));
    this.change = () => held;
    return confirm;
  }

  suspend(userId: string, reason: string): Promise<void> {
    this.calls.push(['suspend', userId, reason]);
    return this.change();
  }

  reinstate(userId: string): Promise<void> {
    this.calls.push(['reinstate', userId]);
    return this.change();
  }

  removeInvite(userId: string): Promise<void> {
    this.calls.push(['removeInvite', userId]);
    return this.change();
  }

  answer(link: CreatedLink = EXAMPLE_LINK): void {
    this.outcome = () => Promise.resolve(link);
  }

  fail(problem: MembersProblem): void {
    this.outcome = () => Promise.reject(new MembersError(problem));
  }

  /** The next calls stay without an answer. */
  wait(): void {
    this.outcome = () => new Promise<never>(() => undefined);
  }

  createInvite(email: string): Promise<CreatedLink> {
    this.calls.push(['createInvite', email]);
    return this.outcome();
  }

  createRecovery(userId: string): Promise<CreatedLink> {
    this.calls.push(['createRecovery', userId]);
    return this.outcome();
  }
}
