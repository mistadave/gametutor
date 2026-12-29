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

type Client = Awaited<ReturnType<SupabaseService['getClient']>>;

export type MembersProblem = 'alreadyMember' | 'notAdmin' | 'noSuchAccount' | 'invalidRequest' | 'alreadyJoined' | 'noSuchMember' | 'unreachable';

/** For a failure that has no sentence of its own. */
export const NOT_ANSWERED = "That didn't work. The server is not responding. Check your connection and try again.";

/** Carries the problem name only: what the server said stays out of the console and the page. */
export class MembersError extends Error {
  constructor(readonly problem: MembersProblem) {
    super(problem);
    this.name = 'MembersError';
  }
}

export function problemOf(error: unknown): MembersProblem {
  return error instanceof MembersError ? error.problem : 'unreachable';
}

/** What the database says when it refuses. */
function refusal(error: { code: string; message: string }, status: number): MembersProblem {
  if (status === 401 || error.code === '42501') return 'notAdmin';
  if (error.code === '23514' && error.message === 'already_joined') return 'alreadyJoined';
  if (error.code === 'P0001' && error.message === 'no_such_member') return 'noSuchMember';
  return 'unreachable';
}

/** The answers of the function. */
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

  async listAccounts(abortSignal: AbortSignal): Promise<Account[]> {
    const rows = await this.call(
      (client, signal) => client.rpc('admin_list_accounts').abortSignal(signal).retry(false),
      abortSignal,
    );
    const date = (value: string | null) => (value ? new Date(value) : null);
    // The generated types call every column non-null; pseudonym, dates and reason can be null.
    return rows!.map((row): Account => ({
      userId: row.user_id,
      email: row.email,
      pseudonym: row.pseudonym,
      role: row.role === 'admin' ? 'admin' : 'member',
      joinedAt: date(row.joined_at),
      linkSentAt: date(row.link_sent_at),
      suspendedAt: date(row.suspended_at),
      suspensionReason: row.suspension_reason,
    }));
  }

  async removeInvite(userId: string): Promise<void> {
    await this.call((client, signal) =>
      client.rpc('admin_remove_invite', { p_user: userId }).abortSignal(signal).retry(false),
    );
  }

  async suspend(userId: string, reason: string): Promise<void> {
    await this.call((client, signal) =>
      client.rpc('admin_suspend', { p_user: userId, p_reason: reason }).abortSignal(signal).retry(false),
    );
  }

  async reinstate(userId: string): Promise<void> {
    await this.call((client, signal) =>
      client.rpc('admin_reinstate', { p_user: userId }).abortSignal(signal).retry(false),
    );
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

  /** One call of a database function, given up after ten seconds. */
  private async call<T>(
    request: (
      client: Client,
      signal: AbortSignal,
    ) => PromiseLike<{ data: T; error: { code: string; message: string } | null; status: number }>,
    abortSignal?: AbortSignal,
  ): Promise<T> {
    const deadline = AbortSignal.timeout(10_000);
    const signal = abortSignal ? AbortSignal.any([abortSignal, deadline]) : deadline;
    try {
      const { data, error, status } = await withDeadline(
        this.supabase.getClient(signal).then((client) => request(client, signal)),
      );
      if (error) throw new MembersError(refusal(error, status));
      return data;
    } catch (error) {
      throw error instanceof MembersError ? error : new MembersError('unreachable');
    }
  }
}
