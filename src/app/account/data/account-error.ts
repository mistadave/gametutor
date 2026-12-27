/** Why an account action failed, as far as a page needs to tell the cases apart. */
export type AccountProblem = 'linkDead' | 'unreachable';

export class AccountError extends Error {
  constructor(
    readonly problem: AccountProblem,
    options?: ErrorOptions,
  ) {
    super(problem, options);
    this.name = 'AccountError';
  }
}
