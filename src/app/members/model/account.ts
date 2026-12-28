export interface Account {
  userId: string;
  email: string;
  pseudonym: string | null;
  role: 'member' | 'admin';
  joinedAt: Date | null;
  linkSentAt: Date | null;
  suspendedAt: Date | null;
  suspensionReason: string | null;
}

/** How long a link works: the second copy of `auth.email.otp_expiry`, keep them together. */
export const LINK_HOURS = 24;

export function openInvites(accounts: Account[]): Account[] {
  return [];
}

export function joinedMembers(accounts: Account[]): Account[] {
  return [];
}

export function linkValidUntil(account: Account): Date | null {
  return null;
}

export function linkExpired(account: Account, now: Date): boolean {
  return false;
}
