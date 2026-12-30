import { inject, Injectable } from '@angular/core';

import { withDeadline } from '@core/deadline';
import { SupabaseService } from '@core/supabase.service';
import type { ReportReason } from '../../links';

export interface OpenReport {
  id: string;
  linkTitle: string;
  gameName: string;
  reason: ReportReason;
  note: string | null;
}

export class ReportsError extends Error {
  constructor(readonly problem: 'unavailable' | 'notAllowed') {
    super(problem);
  }
}

/** The calls of the admin about reports. Every method rejects with a ReportsError only. */
@Injectable({ providedIn: 'root' })
export class ReportsApi {
  private readonly supabase = inject(SupabaseService);

  /** The oldest first. */
  async openReports(cancel: AbortSignal): Promise<OpenReport[]> {
    const signal = AbortSignal.any([cancel, AbortSignal.timeout(10_000)]);
    try {
      const { data, error, status } = await withDeadline(
        this.supabase.getClient(signal).then((client) =>
          client.rpc('admin_open_link_reports').abortSignal(signal).retry(false)),
      );
      if (error?.code === '42501' || status === 401) throw new ReportsError('notAllowed');
      if (error || data === null) throw new ReportsError('unavailable');
      return data.map((row) => ({
        id: row.report_id, linkTitle: row.link_title, gameName: row.game_name,
        reason: row.reason, note: row.note ?? null,
      }));
    } catch (error) {
      throw error instanceof ReportsError ? error : new ReportsError('unavailable');
    }
  }
}
