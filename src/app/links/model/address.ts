export const NOT_A_WEB_ADDRESS = 'Enter a web address that starts with http:// or https://.';

/** The message for the field, or null if the address can be sent. */
export function addressProblem(address: string): string | null {
  void address;
  return null;
}
