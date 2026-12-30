import { randomInt } from 'node:crypto';
import { createServer } from 'node:http';

import { createClient } from '@supabase/supabase-js';

import { stackEnv } from '../../scripts/stack.mjs';
import { handleProposal } from '../../supabase/functions/game-proposals/handler.ts';
import { wikidata } from '../../supabase/functions/game-proposals/wikidata.ts';
import { sql } from './helpers.mjs';

const { url, publishableKey, secretKey } = stackEnv();
const claim = (id) => ({ mainsnak: { datavalue: { value: { id } } } });

/** Runs the shipped proposal handler against the local database and deterministic Wikidata fixtures. */
export async function proposalFixture() {
  const fixtures = ['First', 'Second'].map((label) => {
    const id = randomInt(10 ** 11, 10 ** 12);
    return { id: `Q${id}`, title: `Proposal fixture ${label} ${id}` };
  });
  const redirect = `Q${randomInt(10 ** 12, 10 ** 13)}`;
  const source = wikidata(async (input) => {
    const params = new URL(String(input)).searchParams;
    if (params.get('action') === 'wbsearchentities') {
      return Response.json({ search: fixtures.filter(({ title }) => title.includes(params.get('search') ?? ''))
        .map(({ id, title }) => ({ id, label: title })) });
    }
    const entities = Object.fromEntries((params.get('ids') ?? '').split('|').map((id) => {
      const fixture = id === redirect ? fixtures[0] : fixtures.find((item) => item.id === id);
      return [id, fixture ? {
        id: fixture.id,
        labels: { en: { value: fixture.title } },
        claims: { P31: [claim('Q7889')], P136: [claim('Q54767')], P400: [claim('Q1406')] },
      } : { id, missing: '' }];
    }));
    return Response.json({ entities });
  });

  const auth = { persistSession: false, autoRefreshToken: false };
  const supabaseAdmin = createClient(url, secretKey, { auth });
  const server = createServer(async (incoming, outgoing) => {
    outgoing.setHeader('Access-Control-Allow-Origin', '*');
    outgoing.setHeader('Access-Control-Allow-Headers', incoming.headers['access-control-request-headers'] ?? 'authorization, content-type');
    outgoing.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    if (incoming.method === 'OPTIONS') {
      outgoing.writeHead(204).end();
      return;
    }
    try {
      const supabase = createClient(url, publishableKey, {
        auth, global: { headers: { Authorization: incoming.headers.authorization ?? '' } },
      });
      const chunks = [];
      for await (const chunk of incoming) chunks.push(chunk);
      const request = new Request('http://localhost/game-proposals', {
        method: incoming.method,
        body: incoming.method === 'POST' ? Buffer.concat(chunks) : undefined,
      });
      const response = await handleProposal(request, { supabase, supabaseAdmin }, source);
      outgoing.writeHead(response.status, Object.fromEntries(response.headers));
      outgoing.end(await response.text());
    } catch {
      outgoing.writeHead(500).end();
    }
  });

  await new Promise((done, failed) => server.once('error', failed).listen(0, '127.0.0.1', done));
  return {
    endpoint: `http://127.0.0.1:${server.address().port}/game-proposals`,
    fixtures,
    redirect,
    close() {
      server.close();
      server.closeAllConnections();
      const games = `provider = 'wikidata' and provider_id in (${fixtures.map(({ id }) => `'${id}'`).join(',')})`;
      // The notifications of the proposals first: they stay when their games go.
      sql(`delete from private.admin_notifications
             where kind = 'game_proposal' and source_id in (select id from public.games where ${games});
           delete from public.games where ${games};`);
    },
  };
}
