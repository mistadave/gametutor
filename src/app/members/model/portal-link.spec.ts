import { CreatedLink } from '../data/members.api';
import { portalLink } from './portal-link';

const link = (joined: boolean, type: CreatedLink['type']): CreatedLink => ({
  tokenHash: 'example-token',
  type,
  joined,
  earlier: false,
});

describe('portalLink', () => {
  for (const type of ['invite', 'recovery'] as const) {
    it(`leads an account that has not joined to the join page, with a token of type ${type}`, () => {
      expect(portalLink('https://portal.test/', link(false, type))).toBe(
        `https://portal.test/join#token_hash=example-token&type=${type}`,
      );
    });

    it(`leads a joined account to the new password page, with a token of type ${type}`, () => {
      expect(portalLink('https://portal.test/', link(true, type))).toBe(
        `https://portal.test/new-password#token_hash=example-token&type=${type}`,
      );
    });
  }

  it('keeps the subpath the portal is served under', () => {
    expect(portalLink('http://host.test:8081/tutor/', link(false, 'invite'))).toBe(
      'http://host.test:8081/tutor/join#token_hash=example-token&type=invite',
    );
  });

  it('escapes a token, so that the page reads it back unchanged', () => {
    const url = new URL(portalLink('https://portal.test/', { ...link(false, 'invite'), tokenHash: 'a+b&c=d' }));

    expect(new URLSearchParams(url.hash.slice(1)).get('token_hash')).toBe('a+b&c=d');
  });
});
