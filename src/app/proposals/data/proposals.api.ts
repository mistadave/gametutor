import { inject, Injectable } from '@angular/core';

import { withDeadline } from '@core/deadline';
import { SupabaseService } from '@core/supabase.service';
import type { GameMatch, ProposalStatus } from '../model/proposal';

export interface Submission {
  qid: string;
  status: ProposalStatus;
  submitted: boolean;
}

export class ProposalError extends Error {
  constructor(readonly problem: 'unavailable' | 'notAllowed' | 'unsupported') {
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
