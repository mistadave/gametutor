/** Why an account action failed, as far as a page needs to tell the cases apart. */
export type AccountProblem =
  | 'wrongCredentials'
  | 'linkDead'
  | 'unreachable'
  | 'tooMany'
  | 'passwordShort'
  | 'passwordLong'
  | 'passwordWeak'
  | 'nameTaken'
  | 'nameInvalid'
  | 'nameLimit'
  | 'notAllowed';

/** Carries the problem name only: what the server said stays out of the console and the page. */
export class AccountError extends Error {
  constructor(readonly problem: AccountProblem) {
    super(problem);
    this.name = 'AccountError';
  }
}
