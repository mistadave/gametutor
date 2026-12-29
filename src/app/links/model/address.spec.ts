import { addressProblem } from './address';

const MISSING = 'Enter the address of the link.';
const NOT_WEB = 'Enter a web address that starts with http:// or https://.';
const TOO_LONG = 'Use an address of at most 2000 characters.';

/** A web address of exactly this many characters. */
const ofLength = (length: number) => 'https://example.com/'.padEnd(length, 'a');

describe('addressProblem', () => {
  const table: [string, string, string | null][] = [
    ['nothing', '', MISSING],
    ['only spaces', '   ', MISSING],
    ['no scheme', 'example.com/guide', NOT_WEB],
    ['ftp', 'ftp://example.com', NOT_WEB],
    ['javascript', 'javascript:alert(1)', NOT_WEB],
    ['a scheme without slashes', 'http:example.com', NOT_WEB],
    ['no host', 'https:///guide', NOT_WEB],
    ['a space in the host', 'https://exa mple.com', NOT_WEB],
    ['a user name', 'https://kim@example.com', NOT_WEB],
    ['a password', 'https://kim:secret@example.com', NOT_WEB],
    ['2000 characters', ofLength(2000), null],
    ['2001 characters', ofLength(2001), TOO_LONG],
    ['2000 characters between spaces', `  ${ofLength(2000)}  `, null],
    ['surrounding spaces', '  https://example.com/guide  ', null],
    ['an upper-case scheme', 'HTTPS://Example.com/Guide', null],
    ['an "@" behind the host', 'https://example.com/@kim?to=a@b#c', null],
    ['a port', 'http://localhost:8080/guide', null],
  ];

  it('takes web addresses of at most 2000 characters and refuses everything else', () => {
    for (const [name, address, message] of table) {
      expect(addressProblem(address)).withContext(name).toBe(message);
    }
  });
});
