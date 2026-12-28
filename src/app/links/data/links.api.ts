import { inject, Injectable } from '@angular/core';

import { withDeadline } from '@core/deadline';
import { forgetStoredSession, readStoredSession } from '@core/session.service';
import { SupabaseService } from '@core/supabase.service';
import { LinkLanguage, LinkType, TutorialLink } from '../model/link';

type Client = Awaited<ReturnType<SupabaseService['getClient']>>;

export type LinksProblem = 'notAllowed' | 'invalidAddress' | 'noSuchGame' | 'noSuchLink' | 'linkRemoved' | 'unreachable';

/** For a failure that has no sentence of its own. */
export const NOT_ANSWERED = "That didn't work. The server is not responding. Check your connection and try again.";

/** Carries the problem name only: what the server said stays out of the console and the page. */
export class LinksError extends Error {
  constructor(readonly problem: LinksProblem) {
    super(problem);
    this.name = 'LinksError';
  }
}

export function problemOf(error: unknown): LinksProblem {
  return error instanceof LinksError ? error.problem : 'unreachable';
}

/** What the database says when it refuses. */
function refusal(error: { code: string; message: string }, status: number): LinksProblem {
  if (status === 401 || error.code === '42501') return 'notAllowed';
  if (error.code === '23514' && error.message.includes('links_url')) return 'invalidAddress';
  if (error.code === 'P0001') {
    if (error.message === 'no_such_game') return 'noSuchGame';
    if (error.message === 'no_such_link') return 'noSuchLink';
    if (error.message === 'link_removed') return 'linkRemoved';
  }
  return 'unreachable';
}

/** What the form of the member sends. */
export interface NewLink {
  slug: string;
  url: string;
  title: string;
  type: LinkType;
  language: LinkLanguage;
  tags: string[];
  description: string;
}

/** The answers of the function. The id of a removed link only for the admin. */
export type AddResult =
  | { outcome: 'added'; id: string }
  | { outcome: 'listed'; id: string; title: string }
  | { outcome: 'removed'; id: string | null };

/** The calls of the links. Every method rejects with a LinksError only. */
@Injectable({ providedIn: 'root' })
export class LinksApi {
  private readonly supabase = inject(SupabaseService);

  async gameLinks(slug: string, abortSignal: AbortSignal): Promise<TutorialLink[]> {
    const rows = await this.call(async (client, signal) => {
      const query = () => client.rpc('game_links', { p_slug: slug }).abortSignal(signal).retry(false);
      const storedSession = readStoredSession();
      let result = await query();
      // A refused stored session must not hide the public list from its visitor.
      if (result.status === 401 && storedSession !== null) {
        forgetStoredSession(storedSession);
        signal.throwIfAborted();
        result = await query();
      }
      return result;
    }, abortSignal);

    const date = (value: string | null) => (value ? new Date(value) : null);
    // The generated types call every column non-null; description, pseudonym and dates can be null.
    return rows!.map((row): TutorialLink => ({
      id: row.id,
      url: row.url,
      title: row.title,
      type: row.type,
      language: row.language,
      tags: row.tags,
      description: row.description ?? '',
      pseudonym: row.pseudonym,
      createdAt: new Date(row.created_at),
      upvotes: 0,
      removedAt: date(row.removed_at),
      removalReason: row.removal_reason,
    }));
  }

  async addLink(link: NewLink): Promise<AddResult> {
    const rows = await this.call(
      (client, signal) => client.rpc('add_link', {
        p_slug: link.slug,
        p_url: link.url,
        p_title: link.title,
        p_type: link.type,
        p_language: link.language,
        p_tags: link.tags,
        p_description: link.description,
      }).abortSignal(signal).retry(false),
    );
    const row = rows![0];
    if (row.outcome === 'added') return { outcome: 'added', id: row.link_id };
    if (row.outcome === 'listed') return { outcome: 'listed', id: row.link_id, title: row.link_title };
    return { outcome: 'removed', id: row.link_id ?? null };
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
      if (error) throw new LinksError(refusal(error, status));
      return data;
    } catch (error) {
      throw error instanceof LinksError ? error : new LinksError('unreachable');
    }
  }
}
