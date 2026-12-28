import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import type { AuthChangeEvent, Session, SupabaseClient } from '@supabase/supabase-js';

import type { Database } from './database.types';
import { withDeadline } from './deadline';
import { SESSION_STORAGE_KEY, SupabaseService } from './supabase.service';

export type SessionStatus = 'unknown' | 'signedOut' | 'joining' | 'member' | 'suspended' | 'admin' | 'detailsUnavailable';

export interface SessionState {
  status: SessionStatus;
  userId?: string;
  email?: string;
  pseudonym?: string;
  suspensionReason?: string;
}

/** Where this browser notes whose recovery link still waits for a new password. */
export const PASSWORD_PENDING_KEY = 'gametutor-password-pending';

const SIGNED_OUT: SessionState = { status: 'signedOut' };

export function readStoredSession(): string | null {
  try {
    return localStorage.getItem(SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

function readPasswordPending(): string | null {
  try {
    return localStorage.getItem(PASSWORD_PENDING_KEY);
  } catch {
    return null;
  }
}

/** Forget only the session that failed. Other tabs receive the native storage event. */
export function forgetStoredSession(previous: string): void {
  try {
    if (localStorage.getItem(SESSION_STORAGE_KEY) !== previous) return;
    localStorage.removeItem(SESSION_STORAGE_KEY);
    // The tab that removed it does not receive a native storage event.
    window.dispatchEvent(new StorageEvent('storage', { key: SESSION_STORAGE_KEY }));
  } catch {
    // Storage can be unavailable in this browser.
  }
}

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly supabase = inject(SupabaseService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly current = signal<SessionState>(readStoredSession() === null ? SIGNED_OUT : { status: 'unknown' });
  readonly state = this.current.asReadonly();
  private readonly pendingFor = signal(readPasswordPending());
  /** True while the signed-in person used a recovery link and has not saved a password yet. Cosmetic only. */
  readonly passwordPending = computed(() => {
    const { userId } = this.current();
    return userId !== undefined && this.pendingFor() === userId;
  });

  private revision = 0;
  private userId?: string;
  private unsubscribe?: () => void;
  private authRefresh?: ReturnType<typeof setTimeout>;

  constructor() {
    window.addEventListener('storage', this.onStorage);
    this.destroyRef.onDestroy(() => {
      this.revision++;
      window.removeEventListener('storage', this.onStorage);
      this.unsubscribe?.();
      clearTimeout(this.authRefresh);
    });
    if (this.current().status === 'unknown') void this.refresh();
  }

  /** Holds the user id only, so that the mark means nothing to anybody else. */
  markPasswordPending(): void {
    if (this.userId !== undefined) this.storePasswordPending(this.userId);
  }

  clearPasswordPending(): void {
    this.storePasswordPending(null);
  }

  async refresh(): Promise<SessionState> {
    clearTimeout(this.authRefresh);
    const revision = ++this.revision;
    if (readStoredSession() === null) {
      this.markSignedOut();
      return this.state();
    }

    try {
      const result = await withDeadline(this.readAccount(revision));
      if (revision === this.revision) {
        if (result.status === 'signedOut') await this.signOut();
        else this.current.set(result);
      }
    } catch {
      if (revision === this.revision) {
        // A timed-out client lookup may still complete. It must never start a later query.
        this.revision++;
        if (readStoredSession() === null) this.markSignedOut();
        else this.current.set({ status: 'detailsUnavailable' });
      }
    }
    return this.state();
  }

  async signOut(): Promise<void> {
    const previous = readStoredSession();
    this.clearPasswordPending();
    this.markSignedOut();
    if (previous === null) return;

    try {
      await withDeadline(this.signOutClient(this.revision));
    } catch {
      // The local sign-out still succeeds if client setup or the network fails.
    } finally {
      forgetStoredSession(previous);
    }
  }

  private async signOutClient(revision: number): Promise<void> {
    const client = await this.supabase.getClient();
    if (revision === this.revision) await client.auth.signOut({ scope: 'local' });
  }

  private async readAccount(revision: number): Promise<SessionState> {
    const client = await this.supabase.getClient();
    if (revision !== this.revision) return this.state();
    this.observeAuth(client);
    const { data: { session }, error } = await client.auth.getSession();
    if (revision !== this.revision) return this.state();
    if (error) {
      const refused = error.status === 401 || error.code === 'session_not_found' ||
        error.code === 'refresh_token_not_found' || error.code === 'refresh_token_already_used';
      if (refused || readStoredSession() === null) return SIGNED_OUT;
      return { status: 'detailsUnavailable' };
    }
    if (!session) return SIGNED_OUT;

    const { id: userId, email } = session.user;
    this.userId = userId;
    const result = await client.rpc('my_account').abortSignal(AbortSignal.timeout(10_000)).retry(false);
    if (result.status === 401) return SIGNED_OUT;
    if (result.error) return { status: 'detailsUnavailable' };

    const account = result.data[0];
    if (!account) return SIGNED_OUT;
    const identity = { userId, email };
    if (!account.joined) return { ...identity, status: 'joining' };

    const profile = { ...identity, pseudonym: account.pseudonym ?? undefined };
    if (account.is_admin) return { ...profile, status: 'admin' };
    if (account.suspension_reason != null) {
      return { ...profile, status: 'suspended', suspensionReason: account.suspension_reason };
    }
    return { ...profile, status: 'member' };
  }

  private observeAuth(client: SupabaseClient<Database>): void {
    if (this.unsubscribe) return;
    const { data: { subscription } } = client.auth.onAuthStateChange(this.onAuthChange);
    this.unsubscribe = () => subscription.unsubscribe();
  }

  private readonly onAuthChange = (event: AuthChangeEvent, session: Session | null): void => {
    if (event === 'SIGNED_OUT') {
      this.markSignedOut();
    } else if ((event === 'SIGNED_IN' || event === 'PASSWORD_RECOVERY') && session && session.user.id !== this.userId) {
      // A recovery link signs in too, under its own event.
      this.revision++;
      this.userId = session.user.id;
      this.current.set({ status: 'unknown' });
      clearTimeout(this.authRefresh);
      // Supabase invokes listeners from inside its auth operation. Query after it exits.
      this.authRefresh = setTimeout(() => void this.refresh());
    }
  };

  private readonly onStorage = (event: StorageEvent): void => {
    if (event.key !== SESSION_STORAGE_KEY && event.key !== null) return;
    if (readStoredSession() === null) {
      this.markSignedOut();
    } else if (!this.unsubscribe) {
      this.current.set({ status: 'unknown' });
      void this.refresh();
    }
  };

  private storePasswordPending(userId: string | null): void {
    this.pendingFor.set(userId);
    try {
      if (userId === null) localStorage.removeItem(PASSWORD_PENDING_KEY);
      else localStorage.setItem(PASSWORD_PENDING_KEY, userId);
    } catch {
      // Without storage the form is lost on a reload, nothing more.
    }
  }

  private markSignedOut(): void {
    this.revision++;
    this.userId = undefined;
    clearTimeout(this.authRefresh);
    this.current.set(SIGNED_OUT);
  }
}
