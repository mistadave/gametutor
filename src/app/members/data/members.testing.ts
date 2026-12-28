// Stands in for MembersApi in component tests. Import this from spec files only.
import { CreatedLink, MembersError, MembersProblem } from './members.api';

export const EXAMPLE_LINK: CreatedLink = { tokenHash: 'example-token', type: 'invite', joined: false, earlier: false };

export class FakeMembersApi {
  /** The calls in order: method name, then its argument. */
  calls: string[][] = [];
  private outcome: () => Promise<CreatedLink> = () => Promise.resolve(EXAMPLE_LINK);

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
