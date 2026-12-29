import { inject, Injectable } from '@angular/core';
import type { AuthError } from '@supabase/supabase-js';

import { withDeadline } from '@core/deadline';
import { GUIDELINES_VERSION } from '@core/guidelines';
import { SupabaseService } from '@core/supabase.service';
import { normalisePseudonym } from '../model/credentials';
import { AccountError, AccountProblem } from './account-error';

export interface AcceptedLink {
  email: string;
  /** Whether the account has already finished joining. */
  joined: boolean;
}

type Client = Awaited<ReturnType<SupabaseService['getClient']>>;

/** What the auth server answers for a used, expired, replaced or made-up token. */
const DEAD_LINK_CODES = ['otp_expired', 'validation_failed'];

/** Every method rejects with an AccountError only. */
@Injectable({ providedIn: 'root' })
export class AccountApi {
  private readonly supabase = inject(SupabaseService);

  signIn(email: string, password: string): Promise<void> {
    return this.run(async (client) => {
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (!error) return;
      if (error.status === 429) throw new AccountError('tooMany');
      if (error.code === 'invalid_credentials' || error.code === 'email_not_confirmed') {
        throw new AccountError('wrongCredentials');
      }
      throw new AccountError('unreachable');
    }, true);
  }

  /** Uses the one-time token of an invite or recovery link, which signs its account in. */
  acceptLink(tokenHash: string, type: 'invite' | 'recovery'): Promise<AcceptedLink> {
    return this.run(async (client) => {
      const { data, error } = await withDeadline(client.auth.verifyOtp({ token_hash: tokenHash, type }));
      if (error?.status === 429) throw new AccountError('tooMany');
      if (error && !DEAD_LINK_CODES.includes(error.code ?? '')) {
        throw new AccountError('unreachable');
      }
      // A used link may be our own: an earlier try signed in and then failed or answered too late.
      const user = error ? (await client.auth.getSession()).data.session?.user : data.user;
      if (!user) {
        throw new AccountError('linkDead');
      }
      const { data: accounts } = await client
        .rpc('my_account')
        .abortSignal(AbortSignal.timeout(10_000))
        .retry(false)
        .throwOnError();
      // No row: the account of a stored session has been removed.
      if (!accounts[0]) {
        throw new AccountError('linkDead');
      }
      return { email: user.email ?? '', joined: accounts[0].joined };
    });
  }

  /** A password that is already set counts as saved, so sending the form again works. */
  setPassword(password: string): Promise<void> {
    return this.run(async (client) => {
      const { error } = await withDeadline(client.auth.updateUser({ password }));
      if (error && error.code !== 'same_password') {
        throw new AccountError(passwordRefusal(error));
      }
    });
  }

  joinPortal(pseudonym: string): Promise<void> {
    return this.run(async (client) => {
      const { error, status } = await withDeadline(
        client
          .rpc('join_portal', {
            p_pseudonym: normalisePseudonym(pseudonym),
            p_guidelines_version: GUIDELINES_VERSION,
          })
          .retry(false),
      );
      if (error) {
        throw new AccountError(joinRefusal(error, status));
      }
    });
  }

  changePseudonym(pseudonym: string): Promise<void> {
    const signal = AbortSignal.timeout(10_000);
    return this.run(async (client) => {
      signal.throwIfAborted();
      const { error, status } = await client
        .rpc('change_pseudonym', { p_pseudonym: normalisePseudonym(pseudonym) })
        .abortSignal(signal)
        .retry(false);
      if (!error) return;
      if (error.code === '42501') throw new AccountError('notAllowed');
      if (status === 429) throw new AccountError('tooMany');
      throw new AccountError(pseudonymRefusal(error) ?? 'unreachable');
    }, true);
  }

  private async run<T>(work: (client: Client) => Promise<T>, useDeadline = false): Promise<T> {
    try {
      const result = this.supabase.getClient(AbortSignal.timeout(10_000)).then(work);
      return await (useDeadline ? withDeadline(result) : result);
    } catch (error) {
      throw error instanceof AccountError ? error : new AccountError('unreachable');
    }
  }
}

function passwordRefusal(error: AuthError & { reasons?: string[] }): AccountProblem {
  if (error.status === 429) return 'tooMany';
  switch (error.code) {
    case 'weak_password':
      return error.reasons?.includes('length') ? 'passwordShort' : 'passwordWeak';
    case 'validation_failed':
      return 'passwordLong';
    case 'user_not_found':
    case 'session_not_found':
    case 'refresh_token_not_found':
      return 'linkDead';
    default:
      // What auth-js throws instead of session_not_found, and without a session.
      return error.name === 'AuthSessionMissingError' ? 'linkDead' : 'unreachable';
  }
}

function joinRefusal(error: { code: string; message: string }, status: number): AccountProblem {
  if (status === 429) return 'tooMany';
  if (error.code === 'P0001' && error.message === 'account_removed') return 'linkDead';
  return pseudonymRefusal(error) ?? 'unreachable';
}

function pseudonymRefusal(error: { code: string; message: string }): AccountProblem | undefined {
  if (error.code === '23505') return 'nameTaken';
  if (error.code === '23514' && error.message.includes('profiles_pseudonym_check')) return 'nameInvalid';
  if (error.code === '23514' && error.message === 'too_many_pseudonyms') return 'nameLimit';
  return undefined;
}
