import { inject, Injectable } from '@angular/core';

import type { Database } from '@core/database.types';
import { withDeadline } from '@core/deadline';
import { retryAsVisitor } from '@core/refused-session';
import { SupabaseService } from '@core/supabase.service';
import { LinkLanguage, LinkType, OwnLink, ReportReason, TutorialLink } from '../model/link';

type Client = Awaited<ReturnType<SupabaseService['getClient']>>;
type LinkRow = Database['public']['Functions']['game_links']['Returns'][number];

export interface GameRanking {
  popular: number;
  trending: number;
}

export type LinksProblem =
  | 'notAllowed' | 'invalidAddress' | 'noSuchGame' | 'noSuchLink' | 'linkRemoved' | 'rateLimited' | 'unreachable';

/** A change the database refused, with its link: the answer can come when another one is shown. */
export interface RefusedChange {
  id: string;
  problem: LinksProblem;
}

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
  if (error.code === 'PT429' && error.message === 'link_rate_limit') return 'rateLimited';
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

/** What the author sends to change a link; the address stays. */
export type LinkChange = Pick<NewLink, 'title' | 'type' | 'language' | 'tags' | 'description'> & { id: string };

// The generated types call every column non-null; description, pseudonym and dates can be null.
function toLink(row: LinkRow): TutorialLink {
  return {
    id: row.id,
    url: row.url,
    title: row.title,
    type: row.type,
    language: row.language,
    tags: row.tags,
    description: row.description ?? '',
    pseudonym: row.pseudonym,
    createdAt: new Date(row.created_at),
    upvotes: row.upvotes ?? 0,
    ...(row.can_vote ? { voted: row.voted } : {}),
    removedAt: row.removed_at ? new Date(row.removed_at) : null,
    removalReason: row.removal_reason,
  };
}

/** The calls of the links. Every method rejects with a LinksError only. */
@Injectable({ providedIn: 'root' })
export class LinksApi {
  private readonly supabase = inject(SupabaseService);

  async gameLinks(slug: string, abortSignal: AbortSignal): Promise<TutorialLink[]> {
    const rows = await this.call(
      (client, signal) => retryAsVisitor(
        () => client.rpc('game_links', { p_slug: slug }).abortSignal(signal).retry(false),
        signal,
      ),
      abortSignal,
    );
    return rows!.map(toLink);
  }

  /** The links of a hidden game, removed ones too. For the admin only; nobody can vote on them. */
  async hiddenGameLinks(slug: string, abortSignal: AbortSignal): Promise<TutorialLink[]> {
    const rows = await this.call(
      (client, signal) => client.rpc('admin_hidden_game_links', { p_slug: slug }).abortSignal(signal).retry(false),
      abortSignal,
    );
    return rows!.map(toLink);
  }

  /** The number of visible links by the slug of the game. A game without any is not in it. */
  async linkCounts(abortSignal: AbortSignal): Promise<ReadonlyMap<string, number>> {
    const rows = await this.call(
      (client, signal) => retryAsVisitor(
        () => client.rpc('link_counts').abortSignal(signal).retry(false),
        signal,
      ),
      abortSignal,
    );
    return new Map(rows!.map((row) => [row.slug, row.links]));
  }

  async gameRankings(abortSignal: AbortSignal): Promise<ReadonlyMap<string, GameRanking>> {
    const rows = await this.call(
      (client, signal) => retryAsVisitor(
        () => client.rpc('game_link_rankings').abortSignal(signal).retry(false),
        signal,
      ),
      abortSignal,
    );
    return new Map(rows!.map(({ slug, popular, trending }) => [slug, { popular, trending }]));
  }

  async setLinkVote(id: string, voted: boolean): Promise<{ upvotes: number; voted: boolean }> {
    const rows = await this.call((client, signal) => client.rpc('set_link_vote', { p_id: id, p_voted: voted })
      .abortSignal(signal).retry(false));
    const answer = rows?.[0];
    if (!answer) throw new LinksError('unreachable');
    return answer;
  }

  /** The tags of the listed links, the most used first. For members only. */
  async linkTags(abortSignal: AbortSignal): Promise<string[]> {
    const rows = await this.call(
      (client, signal) => client.rpc('link_tags').abortSignal(signal).retry(false),
      abortSignal,
    );
    return rows!.map((row) => row.tag);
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

  /** The own links of all games, the newest first, the removed ones with them. */
  async myLinks(abortSignal: AbortSignal): Promise<OwnLink[]> {
    const rows = await this.call(
      (client, signal) => client.rpc('my_links').abortSignal(signal).retry(false),
      abortSignal,
    );
    return rows!.map((row) => ({ ...toLink(row), game: { slug: row.game_slug, name: row.game_name } }));
  }

  async updateLink(link: LinkChange): Promise<void> {
    await this.call(
      (client, signal) => client.rpc('update_link', {
        p_id: link.id,
        p_title: link.title,
        p_type: link.type,
        p_language: link.language,
        p_tags: link.tags,
        p_description: link.description,
      }).abortSignal(signal).retry(false),
    );
  }

  async deleteLink(id: string): Promise<void> {
    await this.call((client, signal) => client.rpc('delete_link', { p_id: id }).abortSignal(signal).retry(false));
  }

  /** For members. A second report of the same link is accepted too, and stored once. */
  async reportLink(linkId: string, reason: ReportReason, note: string): Promise<void> {
    await this.call(
      (client, signal) => client.rpc('report_link', { p_link_id: linkId, p_reason: reason, p_note: note })
        .abortSignal(signal).retry(false),
    );
  }

  /** For the admin only, as restoring. */
  async removeLink(id: string, reason: string): Promise<void> {
    await this.call(
      (client, signal) => client.rpc('admin_remove_link', { p_id: id, p_reason: reason }).abortSignal(signal).retry(false),
    );
  }

  async restoreLink(id: string): Promise<void> {
    await this.call((client, signal) => client.rpc('admin_restore_link', { p_id: id }).abortSignal(signal).retry(false));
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
