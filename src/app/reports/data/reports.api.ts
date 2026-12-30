import { inject, Injectable } from '@angular/core';

import { withDeadline } from '@core/deadline';
import { SupabaseService } from '@core/supabase.service';
import type { ReportReason } from '../../links';

type Client = Awaited<ReturnType<SupabaseService['getClient']>>;

/** How many reports one request of the queue asks for. */
export const REPORTS_PAGE = 100;

export interface OpenReport {
  id: string;
  linkId: string;
  linkTitle: string;
  gameName: string;
  reason: ReportReason;
  note: string | null;
}

/** A part of the queue, and how many reports are open in all of it. */
export interface ReportPage {
  reports: OpenReport[];
  total: number;
}

/** `already_handled`: another decision or a removal came first. */
export type ReportOutcome = 'dismissed' | 'removed' | 'already_handled';

export class ReportsError extends Error {
  constructor(readonly problem: 'unavailable' | 'notAllowed' | 'invalidReason') {
    super(problem);
  }
}

/** The calls of the admin about reports. Every method rejects with a ReportsError only. */
@Injectable({ providedIn: 'root' })
export class ReportsApi {
  private readonly supabase = inject(SupabaseService);

  /** The oldest first. The server answers with at most 1000 reports, so `total` counts them all. */
  async openReports(from: number, size: number, cancel: AbortSignal): Promise<ReportPage> {
    const { data, count } = await this.call(
      (client, signal) => client.rpc('admin_open_link_reports', {}, { count: 'exact' })
        .range(from, from + size - 1).abortSignal(signal).retry(false),
      cancel,
    );
    if (count === null) throw new ReportsError('unavailable');
    return {
      total: count,
      reports: data.map((row) => ({
        id: row.report_id, linkId: row.link_id, linkTitle: row.link_title, gameName: row.game_name,
        reason: row.reason, note: row.note ?? null,
      })),
    };
  }

  /** `reason` is for a removal: the author of the link reads it. */
  async resolve(id: string, action: 'dismiss' | 'remove', reason?: string): Promise<ReportOutcome> {
    const { data } = await this.call((client, signal) => client
      .rpc('admin_resolve_link_report', { p_report_id: id, p_action: action, p_reason: reason })
      .abortSignal(signal).retry(false));
    return data as ReportOutcome;
  }

  /** One call of a database function, given up after ten seconds. */
  private async call<T>(
    request: (client: Client, signal: AbortSignal) => PromiseLike<{
      data: T; count: number | null; error: { code: string; message: string } | null; status: number;
    }>,
    cancel?: AbortSignal,
  ): Promise<{ data: NonNullable<T>; count: number | null }> {
    const deadline = AbortSignal.timeout(10_000);
    const signal = cancel ? AbortSignal.any([cancel, deadline]) : deadline;
    try {
      const { data, count, error, status } = await withDeadline(
        this.supabase.getClient(signal).then((client) => request(client, signal)),
      );
      if (error?.code === '42501' || status === 401) throw new ReportsError('notAllowed');
      if (error?.message === 'invalid_reason') throw new ReportsError('invalidReason');
      if (error || data === null || data === undefined) throw new ReportsError('unavailable');
      return { data, count };
    } catch (error) {
      throw error instanceof ReportsError ? error : new ReportsError('unavailable');
    }
  }
}
