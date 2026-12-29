import { dayOf, domainOf } from './link';

describe('link', () => {
  const domains: [string, string, string][] = [
    ['without "www."', 'https://www.example.com/guide', 'example.com'],
    ['without the port', 'http://example.com:8080/guide', 'example.com'],
    ['in lower case', 'HTTPS://WWW.Example.COM/Guide', 'example.com'],
    ['in its xn-- form', 'https://bücher.example/guide', 'xn--bcher-kva.example'],
    // The database takes it, new URL() refuses it.
    ['as it is when it cannot be read', 'http://999.999.999.999', 'http://999.999.999.999'],
  ];
  it('gives the domain of an address', () => {
    for (const [how, address, domain] of domains) expect(domainOf(address)).withContext(how).toBe(domain);
  });

  it('writes the day of the time zone of the browser', () => {
    expect(dayOf(new Date(2026, 11, 28, 23, 59, 59))).toBe('28 Dec 2026');
    expect(dayOf(new Date(2027, 0, 1, 0, 0, 1))).toBe('1 Jan 2027');
  });
});
