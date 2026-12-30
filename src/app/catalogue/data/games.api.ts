import { inject, Injectable, InjectionToken } from '@angular/core';

import type { Database } from '@core/database.types';
import { withDeadline } from '@core/deadline';
import { retryAsVisitor } from '@core/refused-session';
import { SupabaseService } from '@core/supabase.service';
import { Game } from '../model/game';

/** One deadline for settings and query together. */
export const GAMES_TIMEOUT_MS = new InjectionToken<number>('GAMES_TIMEOUT_MS', {
  providedIn: 'root',
  factory: () => 10_000,
});

type Client = Awaited<ReturnType<SupabaseService['getClient']>>;
type GameRow = Database['public']['Functions']['admin_hidden_games']['Returns'][number];

/** Carries the problem name only, for the calls of the admin. */
export class GamesError extends Error {
  constructor(readonly problem: 'notAllowed' | 'unavailable') {
    super(problem);
    this.name = 'GamesError';
  }
}

function toGames(rows: GameRow[]): Game[] {
  const games = rows.map((row): Game => ({
    id: row.id,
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

@Injectable({ providedIn: 'root' })
export class GamesApi {
  private readonly supabase = inject(SupabaseService);
  private readonly timeoutMs = inject(GAMES_TIMEOUT_MS);

  /** The public catalogue. Hidden games are not in it, also for the admin. */
  async listGames(abortSignal: AbortSignal): Promise<Game[]> {
    const signal = AbortSignal.any([abortSignal, AbortSignal.timeout(this.timeoutMs)]);
    const client = await this.supabase.getClient(signal);
    const query = () => client
      .from('games')
      .select('id, slug, name, main_genre, extra_genres, platforms, provider, provider_id')
      .abortSignal(signal)
      .retry(false);

    const { data, error } = await retryAsVisitor(query, signal);
    if (error) throw Object.assign(new Error(error.message), error);
    return toGames(data);
  }

  /** For the admin only, as the two calls below. */
  async listHiddenGames(abortSignal: AbortSignal): Promise<Game[]> {
    const rows = await this.call(
      (client, signal) => client.rpc('admin_hidden_games').abortSignal(signal).retry(false),
      abortSignal,
    );
    return toGames(rows!);
  }

  /** The hidden game of this address, or null if there is none. */
  async hiddenGame(slug: string, abortSignal: AbortSignal): Promise<Game | null> {
    const rows = await this.call(
      (client, signal) => client.rpc('admin_hidden_game', { p_slug: slug }).abortSignal(signal).retry(false),
      abortSignal,
    );
    return toGames(rows!)[0] ?? null;
  }

  async setGameHidden(id: string, hidden: boolean): Promise<void> {
    await this.call(
      (client, signal) => client.rpc('admin_set_game_hidden', { p_id: id, p_hidden: hidden })
        .abortSignal(signal).retry(false),
    );
  }

  /** One call of a database function. Rejects with a GamesError only. */
  private async call<T>(
    request: (
      client: Client,
      signal: AbortSignal,
    ) => PromiseLike<{ data: T; error: { code: string } | null; status: number }>,
    abortSignal?: AbortSignal,
  ): Promise<T> {
    const deadline = AbortSignal.timeout(this.timeoutMs);
    const signal = abortSignal ? AbortSignal.any([abortSignal, deadline]) : deadline;
    try {
      const { data, error, status } = await withDeadline(
        this.supabase.getClient(signal).then((client) => request(client, signal)),
      );
      if (error) throw new GamesError(status === 401 || error.code === '42501' ? 'notAllowed' : 'unavailable');
      return data;
    } catch (error) {
      throw error instanceof GamesError ? error : new GamesError('unavailable');
    }
  }
}
