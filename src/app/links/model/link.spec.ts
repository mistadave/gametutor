import { Constants } from '@core/database.types';
import { dayOf, domainOf, LINK_LANGUAGES, LINK_TYPES } from './link';

describe('link', () => {
  it('names every type of the database in the order of D-01, each with its symbol', () => {
    expect(LINK_TYPES.map((type) => type.value)).toEqual([...Constants.public.Enums.link_type]);
    expect(LINK_TYPES.map((type) => [type.label, type.icon])).toEqual([
      ['Video', 'video'],
      ['Article', 'article'],
      ['Wiki', 'book-open'],
      ['Forum', 'message'],
      ['Tool', 'tool-case'],
      ['Other', 'link'],
    ]);
  });

  it('names every language of the database in the order of D-02', () => {
    expect(LINK_LANGUAGES.map((language) => language.value)).toEqual([...Constants.public.Enums.link_language]);
    expect(LINK_LANGUAGES.map((language) => language.label)).toEqual(['German', 'English', 'French', 'Italian', 'Other']);
  });

  const domains: [string, string, string][] = [
    ['without "www."', 'https://www.example.com/guide', 'example.com'],
    ['without the port', 'http://example.com:8080/guide', 'example.com'],
    ['in lower case', 'HTTPS://WWW.Example.COM/Guide', 'example.com'],
    ['in its xn-- form', 'https://bücher.example/guide', 'xn--bcher-kva.example'],
    // The database takes it, new URL() refuses it.
    ['as it is when it cannot be read', 'http://999.999.999.999', 'http://999.999.999.999'],
  ];
  for (const [how, address, domain] of domains) {
    it(`gives the domain ${how}`, () => expect(domainOf(address)).toBe(domain));
  }

  it('writes the day of the time zone of the browser', () => {
    expect(dayOf(new Date(2026, 11, 28, 23, 59, 59))).toBe('28 Dec 2026');
    expect(dayOf(new Date(2027, 0, 1, 0, 0, 1))).toBe('1 Jan 2027');
  });
});
