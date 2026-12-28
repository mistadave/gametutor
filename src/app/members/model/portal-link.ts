import { CreatedLink } from '../data/members.api';

/**
 * The address to send: the page of this portal that takes the token. `base` is the address the
 * portal is open at. The account decides the page, not the kind of token.
 */
export function portalLink(base: string, link: CreatedLink): string {
  const url = new URL(link.joined ? 'new-password' : 'join', base);
  // In the fragment, which browsers send to no server.
  url.hash = new URLSearchParams({ token_hash: link.tokenHash, type: link.type }).toString();
  return url.href;
}
