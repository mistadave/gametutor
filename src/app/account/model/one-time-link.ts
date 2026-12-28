import { linkedSignal, Signal, WritableSignal } from '@angular/core';

/** What the address behind an invite or recovery link holds. */
export interface OneTimeLink {
  tokenHash: string;
  type: 'invite' | 'recovery';
}

/** How far a page got with the link. Once it has started, this decides what is shown, not the session. */
export type LinkProgress =
  | { step: 'idle' }
  | { step: 'checking' }
  /** The link could not be checked and may be tried again. */
  | { step: 'unreachable'; tooMany?: boolean }
  | { step: 'dead' }
  | { step: 'accepted'; email: string };

/** The one-time token of an address fragment, or null if it holds none the pages accept. */
export function readLink(fragment: string | null): OneTimeLink | null {
  const params = new URLSearchParams(fragment ?? '');
  const tokenHash = params.get('token_hash');
  const type = params.get('type');
  return tokenHash && (type === 'invite' || type === 'recovery') ? { tokenHash, type } : null;
}

/** A new link and a sign-out start over. The removal of an accepted token does not. */
export function linkProgress(
  link: Signal<OneTimeLink | null>,
  signedOut: Signal<boolean>,
): WritableSignal<LinkProgress> {
  return linkedSignal<{ link: OneTimeLink | null; signedOut: boolean }, LinkProgress>({
    source: () => ({ link: link(), signedOut: signedOut() }),
    computation: (now, previous) => {
      if (!previous) return { step: 'idle' };
      const otherLink = now.link !== previous.source.link &&
        (now.link !== null || previous.value.step !== 'accepted');
      const signOut = now.signedOut && !previous.source.signedOut;
      return otherLink || signOut ? { step: 'idle' } : previous.value;
    },
  });
}
