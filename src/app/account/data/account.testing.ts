// Stands in for AccountApi in component tests. Import this from spec files only.
import { AccountError, AccountProblem } from './account-error';
import { AcceptedLink } from './account.api';

type Method = 'acceptLink' | 'setPassword' | 'joinPortal' | 'signIn' | 'changePseudonym';

export class FakeAccountApi {
  /** The calls in order: method name, then its arguments. */
  calls: string[][] = [];
  private account: AcceptedLink = { email: 'kim@example.com', joined: false };
  private readonly outcomes = new Map<Method, () => Promise<never>>();

  /** Every call succeeds again. */
  answer(account = this.account): void {
    this.account = account;
    this.outcomes.clear();
  }

  fail(method: Method, problem: AccountProblem): void {
    this.outcomes.set(method, () => Promise.reject(new AccountError(problem)));
  }

  /** The next calls of this method stay without an answer. */
  wait(method: Method): void {
    this.outcomes.set(method, () => new Promise<never>(() => undefined));
  }

  acceptLink(tokenHash: string, type: string): Promise<AcceptedLink> {
    return this.run('acceptLink', this.account, tokenHash, type);
  }

  setPassword(password: string): Promise<void> {
    return this.run('setPassword', undefined, password);
  }

  joinPortal(pseudonym: string): Promise<void> {
    return this.run('joinPortal', undefined, pseudonym);
  }

  signIn(email: string, password: string): Promise<void> {
    return this.run('signIn', undefined, email, password);
  }

  changePseudonym(pseudonym: string): Promise<void> {
    return this.run('changePseudonym', undefined, pseudonym);
  }

  private run<T>(method: Method, result: T, ...args: string[]): Promise<T> {
    this.calls.push([method, ...args]);
    return this.outcomes.get(method)?.() ?? Promise.resolve(result);
  }
}
