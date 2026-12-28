// The rules as the page explains them. The database decides.
const LETTERS = 'A-Za-z0-9ÄÖÜẞÀÂÆÇÉÈÊËÎÏÔŒÙÛŸäöüßàâæçéèêëîïôœùûÿ';
const PSEUDONYM = new RegExp(`^[${LETTERS}][${LETTERS}_-]*$`);

export const PSEUDONYM_LETTERS =
  'Use only letters (also ä, ö, ü or é), digits, _ and -, starting with a letter or digit.';

/** The database holds the number too, keep them together. */
export const PSEUDONYM_LIMIT =
  'You have used 10 pseudonyms, the most an account can have. You can switch back to one you had before.';

/** Why a password is refused, by the page or by the server. */
export const PASSWORD_REFUSALS = {
  passwordShort: 'Use at least 10 characters.',
  passwordLong: 'Use at most 72 characters. Letters like ä or é count twice.',
  passwordWeak: 'This password is too easy to guess. Choose another one.',
};

export function normalisePseudonym(input: string): string {
  return input.normalize('NFC').trim();
}

export function pseudonymProblem(input: string): string | null {
  const name = normalisePseudonym(input);
  if (!name) return 'Enter a pseudonym.';
  if (name.length < 3 || name.length > 24) return 'Use 3 to 24 characters.';
  return PSEUDONYM.test(name) ? null : PSEUDONYM_LETTERS;
}

/** The least counts characters, the most counts bytes: the limit of the backend. */
export function passwordProblem(password: string): string | null {
  if (!password) return 'Enter your password.';
  if ([...password].length < 10) return PASSWORD_REFUSALS.passwordShort;
  if (new TextEncoder().encode(password).length > 72) return PASSWORD_REFUSALS.passwordLong;
  return null;
}
