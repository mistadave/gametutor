// The rules as the page explains them. The database decides.
const LETTERS = 'A-Za-z0-9ÄÖÜẞÀÂÆÇÉÈÊËÎÏÔŒÙÛŸäöüßàâæçéèêëîïôœùûÿ';
const PSEUDONYM = new RegExp(`^[${LETTERS}][${LETTERS}_-]*$`);

export const PSEUDONYM_LETTERS =
  'Use only letters (also ä, ö, ü or é), digits, _ and -, starting with a letter or digit.';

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
  if ([...password].length < 10) return 'Use at least 10 characters.';
  if (new TextEncoder().encode(password).length > 72) {
    return 'Use at most 72 characters. Letters like ä or é count twice.';
  }
  return null;
}
