import { inject, Injectable } from '@angular/core';

import { withDeadline } from '@core/deadline';
import { SupabaseService } from '@core/supabase.service';
import type { GameMatch, ProposalStatus } from '../model/proposal';

type Client = Awaited<ReturnType<SupabaseService['getClient']>>;
type RpcError = { code: string };

/** How many proposals one request of the queue asks for. */
export const PROPOSALS_PAGE = 100;

export interface OwnProposal {
  id: string;
  slug: string;
  name: string;
  status: ProposalStatus;
  rejectionReason: string | null;
}

export type PendingProposal = Omit<GameMatch, 'status'> & { id: string };

/** A part of the queue, and how many proposals are pending in all of it. */
export interface ProposalPage {
  proposals: PendingProposal[];
  total: number;
}

export interface Submission {
  qid: string;
  status: ProposalStatus;
  submitted: boolean;
}

export class ProposalError extends Error {
  constructor(readonly problem: 'unavailable' | 'notAllowed' | 'unsupported' | 'stale' | 'invalidReason') {
    super(problem);
  }
}

@Injectable({ providedIn: 'root' })
export class ProposalsApi {
  private readonly supabase = inject(SupabaseService);

  async search(query: string, cancel: AbortSignal): Promise<GameMatch[]> {
    const data = await this.invoke<{ games: GameMatch[] }>({ action: 'search', query }, cancel);
    return data.games;
  }

  submit(qid: string, cancel: AbortSignal): Promise<Submission> {
    return this.invoke<Submission>({ action: 'submit', qid }, cancel);
  }

  async history(cancel: AbortSignal): Promise<OwnProposal[]> {
    const { data: rows } = await this.rpc((client, signal) =>
      client.rpc('my_game_proposals').abortSignal(signal).retry(false), cancel);
    return rows.map((row) => ({
      id: row.game_id, slug: row.slug, name: row.name, status: row.status,
      rejectionReason: row.rejection_reason ?? null,
    }));
  }

  /** The oldest first. The server answers with at most 1000 proposals, so `total` counts them all. */
  async pending(from: number, size: number, cancel: AbortSignal): Promise<ProposalPage> {
    const { data, count } = await this.rpc((client, signal) =>
      client.rpc('admin_pending_game_proposals', {}, { count: 'exact' })
        .range(from, from + size - 1).abortSignal(signal).retry(false), cancel);
    if (count === null) throw new ProposalError('unavailable');
    return {
      total: count,
      proposals: data.map((row) => ({
        id: row.game_id, qid: row.qid, name: row.name,
        mainGenre: row.main_genre, extraGenres: row.extra_genres, platforms: row.platforms,
      })),
    };
  }

  async review(id: string, reason: string | null, cancel: AbortSignal): Promise<ProposalStatus> {
    const { data } = await this.rpc((client, signal) => client.rpc('admin_review_game_proposal', {
      p_id: id, p_approve: reason === null, ...(reason === null ? {} : { p_reason: reason }),
    }).abortSignal(signal).retry(false), cancel);
    return data;
  }

  private async rpc<T>(
    request: (client: Client, signal: AbortSignal) => PromiseLike<{
      data: T | null; count: number | null; error: RpcError | null; status: number;
    }>,
    cancel: AbortSignal,
  ): Promise<{ data: T; count: number | null }> {
    const signal = AbortSignal.any([cancel, AbortSignal.timeout(10_000)]);
    try {
      const { data, count, error, status } = await withDeadline(
        this.supabase.getClient(signal).then((client) => request(client, signal)),
      );
      if (error?.code === '42501' || status === 401) throw new ProposalError('notAllowed');
      if (error?.code === 'PT409') throw new ProposalError('stale');
      if (error?.code === '23514') throw new ProposalError('invalidReason');
      if (error || data === null) throw new ProposalError('unavailable');
      return { data, count };
    } catch (error) {
      throw error instanceof ProposalError ? error : new ProposalError('unavailable');
    }
  }

  private async invoke<T>(body: Record<string, string>, cancel: AbortSignal): Promise<T> {
    const signal = AbortSignal.any([cancel, AbortSignal.timeout(10_000)]);
    try {
      return await withDeadline(this.supabase.getClient(signal).then(async (client) => {
        signal.throwIfAborted();
        const { data, error } = await client.functions.invoke<T>('game-proposals', { body, signal });
        signal.throwIfAborted();
        if (!error && data) return data;
        const response = error?.context;
        if (response instanceof Response) {
          if (response.status === 409 && body['action'] === 'submit') return await response.json() as T;
          if (response.status === 401 || response.status === 403) throw new ProposalError('notAllowed');
          if (response.status === 422) throw new ProposalError('unsupported');
        }
        throw new ProposalError('unavailable');
      }));
    } catch (error) {
      throw error instanceof ProposalError ? error : new ProposalError('unavailable');
    }
  }
}
