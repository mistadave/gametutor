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

/** Accounts that have not finished joining, newest link first. */
export function openInvites(accounts: Account[]): Account[] {
  const sent = (account: Account) => account.linkSentAt?.getTime() ?? 0;
  return accounts
    .filter((account) => !account.joinedAt)
    .sort((a, b) => sent(b) - sent(a) || a.email.localeCompare(b.email, 'en'));
}

export function joinedMembers(accounts: Account[]): Account[] {
  return accounts
    .filter((account) => account.joinedAt)
    .sort(
      (a, b) =>
        // 'base' ignores upper and lower case and accents, so such names count as equal.
        (a.pseudonym ?? '').localeCompare(b.pseudonym ?? '', 'en', { sensitivity: 'base' }) ||
        a.userId.localeCompare(b.userId, 'en'),
    );
}

export function linkValidUntil(account: Account): Date | null {
  return account.linkSentAt && new Date(account.linkSentAt.getTime() + LINK_HOURS * 3_600_000);
}

/** Without a link there is nothing to use, which counts as expired too. */
export function linkExpired(account: Account, now: Date): boolean {
  const until = linkValidUntil(account);
  return until === null || now >= until;
}
