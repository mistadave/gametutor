import assert from 'node:assert/strict';
import { test } from 'node:test';
import { wikidata, WikidataUnavailable } from './wikidata.ts';

const claim = (id: string, rank = 'normal') => ({ rank, mainsnak: { datavalue: { value: { id } } } });
const game = {
  id: 'Q123',
  labels: { fr: { value: 'Jeu' }, en: { value: 'Fixture game' } },
  claims: {
    P31: [claim('Q7889')],
    P136: [claim('Q54767'), claim('Q744038', 'preferred'), claim('Q744038'), claim('Q1189206', 'deprecated')],
    P400: [claim('Q1406'), claim('Q388'), claim('Q94'), claim('Q1')],
  },
};
const expected = { qid: 'Q123', name: 'Fixture game', mainGenre: 'rpg', extraGenres: ['puzzle'], platforms: ['pc', 'mobile'] };

test('search uses the Action API, batches details and returns only eligible canonical games', async () => {
  const requests: URL[] = [];
  const client = wikidata(async (input, init) => {
    const url = new URL(String(input));
    requests.push(url);
    assert.equal(url.origin + url.pathname, 'https://www.wikidata.org/w/api.php');
    assert.match(new Headers(init?.headers).get('User-Agent') ?? '', /GameTutor/);
    assert.equal(init?.redirect, 'error');
    assert.ok(init?.signal);
    return Response.json(url.searchParams.get('action') === 'wbsearchentities'
      ? { search: ['Q123', 'Q124', 'Q125', 'Q126', 'Q127', 'Q128'].map((id) => ({ id })) }
      : {
        redirects: [{ from: 'Q124', to: 'Q123' }],
        entities: {
          Q123: game,
          Q125: { id: 'Q125', missing: '' },
          Q126: { ...game, id: 'Q126', claims: { P31: [claim('Q5')] } },
          Q127: { ...game, id: 'Q127', claims: { P31: [claim('Q7889'), claim('Q96240590')] } },
          Q128: { ...game, id: 'Q128', labels: { zh: { value: '游戏' }, de: { value: 'Spiel' } },
            claims: { P31: [claim('Q7889')], P136: [claim('Q1')] } },
        },
      });
  });
  assert.deepEqual(await client.search('  Fixture & game  '), [
    expected, { qid: 'Q128', name: 'Spiel', mainGenre: 'other', extraGenres: [], platforms: [] },
  ]);
  assert.equal(requests.length, 2);
  assert.equal(requests[0].searchParams.get('search'), 'Fixture & game');
  assert.equal(requests[0].searchParams.get('limit'), '12');
  assert.equal(requests[1].searchParams.get('ids'), 'Q123|Q124|Q125|Q126|Q127|Q128');
  assert.equal(requests[1].searchParams.get('props'), 'labels|claims');
});

test('a submitted redirect returns the entity ID and missing or ineligible items return null', async () => {
  const client = wikidata(async (input) => {
    const id = new URL(String(input)).searchParams.get('ids')!;
    const entities = {
      Q124: game,
      Q125: { id, missing: '' },
      Q126: { ...game, id, claims: { P31: [claim('Q7889'), claim('Q1066707')] } },
    };
    return Response.json({ entities });
  });
  assert.deepEqual(await client.game('Q124'), expected);
  assert.equal(await client.game('Q125'), null);
  assert.equal(await client.game('Q126'), null);
});

test('rejects malformed IDs and blank or overlong searches before fetching', async () => {
  const client = wikidata(async () => assert.fail('unexpected request'));
  assert.deepEqual(await client.search(' '), []);
  assert.deepEqual(await client.search('x'.repeat(101)), []);
  assert.equal(await client.game('Q01'), null);
});

test('throttling, timeouts and API errors become unavailable without retry', async () => {
  for (const failure of [
    () => new Response(null, { status: 429 }),
    () => { throw new DOMException('Timed out', 'TimeoutError'); },
    () => Response.json({ error: { code: 'maxlag' } }),
    () => Response.json({ invalid: true }),
  ]) {
    let calls = 0;
    const client = wikidata(async () => {
      calls++;
      return failure();
    });
    await assert.rejects(client.search('Fixture'), WikidataUnavailable);
    assert.equal(calls, 1);
  }
});
