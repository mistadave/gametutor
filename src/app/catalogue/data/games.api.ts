import { inject, Injectable, InjectionToken } from '@angular/core';

import { retryAsVisitor } from '@core/refused-session';
import { SupabaseService } from '@core/supabase.service';
import { Game } from '../model/game';

/** One deadline for settings and query together. */
export const GAMES_TIMEOUT_MS = new InjectionToken<number>('GAMES_TIMEOUT_MS', {
  providedIn: 'root',
  factory: () => 10_000,
});

@Injectable({ providedIn: 'root' })
export class GamesApi {
  private readonly supabase = inject(SupabaseService);
  private readonly timeoutMs = inject(GAMES_TIMEOUT_MS);

  async listGames(abortSignal: AbortSignal): Promise<Game[]> {
    const signal = AbortSignal.any([abortSignal, AbortSignal.timeout(this.timeoutMs)]);
    const client = await this.supabase.getClient(signal);
    const query = () => client
      .from('games')
      .select('slug, name, main_genre, extra_genres, platforms, provider, provider_id')
      .abortSignal(signal)
      .retry(false);

    const { data, error } = await retryAsVisitor(query, signal);
    if (error) throw Object.assign(new Error(error.message), error);

    const games = data.map((row): Game => ({
      slug: row.slug,
      name: row.name,
      mainGenre: row.main_genre,
      extraGenres: row.extra_genres,
      platforms: row.platforms,
      provider: row.provider,
      providerId: row.provider_id,
    }));
    // Sorted here: the order of the database depends on its collation.
    return games.sort(
      (a, b) =>
        // 'accent' ignores upper and lower case, so such names count as equal.
        a.name.localeCompare(b.name, 'en', { sensitivity: 'accent' }) ||
        a.slug.localeCompare(b.slug, 'en'),
    );
  }
}
