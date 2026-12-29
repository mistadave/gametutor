import { normalisePseudonym, passwordProblem, pseudonymProblem } from './credentials';

const EMPTY = 'Enter a pseudonym.';
const LENGTH = 'Use 3 to 24 characters.';
const LETTERS = 'Use only letters (also ä, ö, ü or é), digits, _ and -, starting with a letter or digit.';
const TOO_LONG = 'Use at most 72 characters. Letters like ä or é count twice.';

describe('pseudonymProblem', () => {
  const cases: [string, string | null][] = [
    ['', EMPTY],
    ['   ', EMPTY],
    ['ab', LENGTH],
    ['a'.repeat(25), LENGTH],
    ['a'.repeat(24), null],
    ['a b', LETTERS],
    ['_abc', LETTERS],
    ['\u0410nna', LETTERS], // Cyrillic A
    ['Zo\u00eb', null],
    ['Zoe\u0308', null], // decomposed
    [' Pixel_Pete ', null],
  ];
  it('checks presence, length and letters', () => {
    for (const [input, expected] of cases) {
      expect(pseudonymProblem(input)).withContext(JSON.stringify(input)).toBe(expected);
    }
  });

  it('composes and trims', () => {
    expect(normalisePseudonym(' Zoe\u0308 ')).toBe('Zo\u00eb');
  });
});

describe('passwordProblem', () => {
  const cases: [string, string, string | null][] = [
    ['nothing', '', 'Enter your password.'],
    ['9 characters', 'a'.repeat(9), 'Use at least 10 characters.'],
    ['10 emoji', '\u{1F600}'.repeat(10), null],
    ['36 ü', '\u00fc'.repeat(36), null],
    ['37 ü', '\u00fc'.repeat(37), TOO_LONG],
    ['73 letters', 'a'.repeat(73), TOO_LONG],
  ];
  it('checks presence, characters and bytes', () => {
    for (const [name, password, expected] of cases) {
      expect(passwordProblem(password)).withContext(name).toBe(expected);
    }
  });
});
