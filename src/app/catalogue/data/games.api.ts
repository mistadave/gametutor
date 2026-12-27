import { inject, Injectable, InjectionToken } from '@angular/core';

import { SupabaseService } from '../../core/supabase.service';

/** One deadline for settings and query together. */
export const GAMES_TIMEOUT_MS = new InjectionToken<number>('GAMES_TIMEOUT_MS', {
  providedIn: 'root',
  factory: () => 10_000,
});

@Injectable({ providedIn: 'root' })
export class GamesApi {
  private readonly supabase = inject(SupabaseService);
  private readonly timeoutMs = inject(GAMES_TIMEOUT_MS);

  async listGames(abortSignal: AbortSignal): Promise<{ slug: string; name: string }[]> {
    const signal = AbortSignal.any([abortSignal, AbortSignal.timeout(this.timeoutMs)]);
    const client = await this.supabase.getClient(signal);
    const { data } = await client
      .from('games')
      .select('slug, name')
      .abortSignal(signal)
      .retry(false)
      .throwOnError();
    // Sorted here: the order of the database depends on its collation.
    return (data as { slug: string; name: string }[]).sort(
      (a, b) => a.name.localeCompare(b.name, 'en') || a.slug.localeCompare(b.slug, 'en'),
    );
  }
}
