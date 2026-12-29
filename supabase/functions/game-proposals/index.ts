import { withSupabase } from '@supabase/server';
import { isQid, maxQueryLength, wikidata } from './wikidata.ts';

type Input = { action: 'search'; query: string } | { action: 'submit'; qid: string };
type Status = 'proposed' | 'approved' | 'rejected';

const noStore = { 'Cache-Control': 'no-store' };
const fail = (status: number, code: string) => Response.json({ code }, { status, headers: noStore });

function parseRequest(value: unknown): Input | null {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== 2 || !('action' in value)) return null;
  if (value.action === 'search' && 'query' in value && typeof value.query === 'string') {
    const query = value.query.trim();
    if (query && [...query].length <= maxQueryLength) return { action: 'search', query };
  }
  if (value.action === 'submit' && 'qid' in value && isQid(value.qid)) {
    return { action: 'submit', qid: value.qid };
  }
  return null;
}

export function proposalHandler(source = wikidata()) {
  return withSupabase({ auth: 'user' }, async (request, context) => {
    if (request.method !== 'POST') return fail(405, 'method_not_allowed');
    const input = parseRequest(await request.json().catch(() => null));
    if (!input) return fail(400, 'invalid_request');

    const auth = await context.supabase.auth.getUser();
    if (auth.error || !auth.data.user) {
      if (auth.error?.status === 0 || (auth.error?.status ?? 0) >= 500) return fail(503, 'unavailable');
      return fail(401, 'unauthorized');
    }
    const account = await context.supabase.rpc('my_account').maybeSingle();
    if (account.error) return fail(503, 'unavailable');
    const member = account.data as { joined: boolean; suspension_reason: string | null } | null;
    if (!member?.joined || member.suspension_reason !== null) return fail(403, 'not_allowed');

    if (input.action === 'search') {
      const games = await source.search(input.query).catch(() => null);
      if (!games) return fail(503, 'unavailable');
      if (!games.length) return Response.json({ games: [] }, { headers: noStore });
      const lookup = await context.supabase.rpc('game_proposal_lookup', { p_qids: games.map(({ qid }) => qid) });
      if (lookup.error) return lookup.error.code === '42501'
        ? fail(403, 'not_allowed')
        : fail(503, 'unavailable');
      const rows = lookup.data as { qid: string; status: Status }[];
      const states = new Map(rows.map(({ qid, status }) => [qid, status]));
      return Response.json({
        games: games.map((game) => ({ ...game, status: states.get(game.qid) ?? null })),
      }, { headers: noStore });
    }

    const game = await source.game(input.qid).catch(() => undefined);
    if (game === undefined) return fail(503, 'unavailable');
    if (game === null) return fail(422, 'unsupported_game');
    const proposal = await context.supabaseAdmin.rpc('submit_game_proposal', {
      p_actor: auth.data.user.id,
      p_qid: game.qid,
      p_name: game.name,
      p_main_genre: game.mainGenre,
      p_extra_genres: game.extraGenres,
      p_platforms: game.platforms,
    }).single();
    if (proposal.error) return proposal.error.code === '42501'
      ? fail(403, 'not_allowed')
      : fail(503, 'unavailable');
    const result = proposal.data as { submitted: boolean; status: Status };
    return Response.json({ qid: game.qid, status: result.status, submitted: result.submitted }, {
      status: result.submitted ? 201 : 409,
      headers: noStore,
    });
  });
}

export default { fetch: proposalHandler() };
