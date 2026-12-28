export const NOT_A_WEB_ADDRESS = 'Enter a web address that starts with http:// or https://.';

// A host without user name or password, then no space and no backslash. The database decides.
const WEB_ADDRESS = /^https?:\/\/[^/?#@\s\\]+([/?#][^\s\\]*)?$/i;

/** The message for the field, or null if the address can be sent. */
export function addressProblem(address: string): string | null {
  const trimmed = address.trim();
  if (!trimmed) return 'Enter the address of the link.';
  if (trimmed.length > 2000) return 'Use an address of at most 2000 characters.';
  return WEB_ADDRESS.test(trimmed) ? null : NOT_A_WEB_ADDRESS;
}
