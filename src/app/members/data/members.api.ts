import { inject, Injectable } from '@angular/core';

import { withDeadline } from '@core/deadline';
import { SupabaseService } from '@core/supabase.service';
import { Account } from '../model/account';

/** What the function answers for an invite or recovery link. The token opens the account. */
export interface CreatedLink {
  tokenHash: string;
  type: 'invite' | 'recovery';
  /** Whether the account has finished joining, which decides the page of the link. */
  joined: boolean;
  /** Whether a link for this account may exist from before. */
  earlier: boolean;
}

export type MembersProblem = 'alreadyMember' | 'notAdmin' | 'noSuchAccount' | 'invalidRequest' | 'unreachable';

/** Carries the problem name only: what the server said stays out of the console and the page. */
export class MembersError extends Error {
  constructor(readonly problem: MembersProblem) {
    super(problem);
    this.name = 'MembersError';
  }
}

const PROBLEMS: Partial<Record<number, MembersProblem>> = {
  400: 'invalidRequest',
  401: 'notAdmin',
  403: 'notAdmin',
  404: 'noSuchAccount',
  409: 'alreadyMember',
};

/** The calls of the admin. Every method rejects with a MembersError only. */
@Injectable({ providedIn: 'root' })
export class MembersApi {
  private readonly supabase = inject(SupabaseService);

  listAccounts(abortSignal: AbortSignal): Promise<Account[]> {
    return Promise.resolve([]);
  }

  createInvite(email: string): Promise<CreatedLink> {
    return this.createLink({ action: 'invite', email });
  }

  createRecovery(userId: string): Promise<CreatedLink> {
    return this.createLink({ action: 'recovery', userId });
  }

  private async createLink(body: Record<string, string>): Promise<CreatedLink> {
    try {
      const { data, error } = await withDeadline(
        this.supabase
          .getClient(AbortSignal.timeout(10_000))
          .then((client) => client.functions.invoke<CreatedLink>('invite-member', { body })),
      );
      if (error) {
        // The answer of the function, if there is one. supabase-js stays out of the initial bundle.
        const status = error.context instanceof Response ? error.context.status : 0;
        throw new MembersError(PROBLEMS[status] ?? 'unreachable');
      }
      const { tokenHash, type, joined, earlier } = data!;
      return { tokenHash, type, joined, earlier };
    } catch (error) {
      throw error instanceof MembersError ? error : new MembersError('unreachable');
    }
  }
}
