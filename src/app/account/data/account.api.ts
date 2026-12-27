import { inject, Injectable } from '@angular/core';

import { SupabaseService } from '@core/supabase.service';
import { AccountError } from './account-error';

export interface AcceptedLink {
  email: string;
  /** Whether the account has already finished joining. */
  joined: boolean;
}

/** What the auth server answers for a used, expired, replaced or made-up token. */
const DEAD_LINK_CODES = ['otp_expired', 'validation_failed'];

/** Every method rejects with an AccountError only. */
@Injectable({ providedIn: 'root' })
export class AccountApi {
  private readonly supabase = inject(SupabaseService);

  /** Uses the one-time token of an invite or recovery link, which signs its account in. */
  async acceptLink(tokenHash: string, type: 'invite' | 'recovery'): Promise<AcceptedLink> {
    try {
      const client = await this.supabase.getClient(AbortSignal.timeout(10_000));
      const { data, error } = await client.auth.verifyOtp({ token_hash: tokenHash, type });
      if (error) {
        const dead = DEAD_LINK_CODES.includes(error.code ?? '');
        throw new AccountError(dead ? 'linkDead' : 'unreachable');
      }
      const account = await client
        .rpc('my_account')
        .abortSignal(AbortSignal.timeout(10_000))
        .retry(false)
        .single()
        .throwOnError();
      return { email: data.user?.email ?? '', joined: account.data.joined };
    } catch (error) {
      throw error instanceof AccountError ? error : new AccountError('unreachable', );
    }
  }

  async setPassword(password: string): Promise<void> {}

  async joinPortal(pseudonym: string): Promise<void> {}
}
