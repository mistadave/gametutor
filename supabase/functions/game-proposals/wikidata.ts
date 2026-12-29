type Genre = 'action' | 'adventure' | 'mmo' | 'moba' | 'platformer' | 'puzzle' |
  'racing' | 'rpg' | 'sandbox' | 'shooter' | 'simulation' | 'sports' | 'strategy' | 'other';
type Platform = 'pc' | 'playstation' | 'xbox' | 'nintendo' | 'mobile';

export interface WikidataGame {
  qid: string;
  name: string;
  mainGenre: Genre;
  extraGenres: Genre[];
  platforms: Platform[];
}

interface Claim {
  rank?: string;
  mainsnak?: { datavalue?: { value?: { id?: string } } };
}

interface Entity {
  id: string;
  missing?: unknown;
  labels?: Record<string, { value: string }>;
  claims?: Record<string, Claim[]>;
}

const api = 'https://www.wikidata.org/w/api.php';
const limit = 12;
export const maxQueryLength = 100;
export const isQid = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= 100 && /^Q[1-9][0-9]*$/.test(value);

const unsupportedClasses = new Set(['Q1066707', 'Q209163', 'Q16070115', 'Q96240590', 'Q865493']);
const genres = new Map<string, Genre>([
  ['Q270948', 'action'], ['Q343568', 'adventure'], ['Q23916', 'adventure'],
  ['Q175173', 'mmo'], ['Q862490', 'mmo'], ['Q1189206', 'moba'], ['Q828322', 'platformer'],
  ['Q54767', 'puzzle'], ['Q860750', 'racing'], ['Q744038', 'rpg'], ['Q1422746', 'rpg'],
  ['Q25397095', 'sandbox'], ['Q185029', 'shooter'], ['Q4282636', 'shooter'],
  ['Q1610017', 'simulation'], ['Q868217', 'sports'], ['Q472055', 'strategy'],
  ['Q208189', 'strategy'], ['Q2176159', 'strategy'],
]);
const platforms = new Map<string, Platform>([
  ['Q1406', 'pc'], ['Q388', 'pc'], ['Q14116', 'pc'],
  ['Q10677', 'playstation'], ['Q10680', 'playstation'], ['Q10683', 'playstation'],
  ['Q5014725', 'playstation'], ['Q63184502', 'playstation'],
  ['Q132020', 'xbox'], ['Q48263', 'xbox'], ['Q13361286', 'xbox'], ['Q98973368', 'xbox'], ['Q64513817', 'xbox'],
  ['Q98967383', 'xbox'],
  ['Q19610114', 'nintendo'], ['Q8079', 'nintendo'],
  ['Q94', 'mobile'], ['Q48493', 'mobile'],
]);

function claims(entity: Entity, property: string): string[] {
  return (entity.claims?.[property] ?? [])
    .filter((claim) => claim.rank !== 'deprecated')
    .sort((left, right) => Number(right.rank === 'preferred') - Number(left.rank === 'preferred'))
    .map((claim) => claim.mainsnak?.datavalue?.value?.id)
    .filter(isQid);
}

function mapClaims<T>(ids: string[], mapping: Map<string, T>): T[] {
  const values = new Set<T>();
  for (const id of ids) {
    const value = mapping.get(id);
    if (value !== undefined) values.add(value);
  }
  return [...values];
}

function mapEntity(entity: Entity | undefined, fallback = ''): WikidataGame | null {
  if (!entity || 'missing' in entity || !isQid(entity.id)) return null;
  const classes = claims(entity, 'P31');
  if (!classes.includes('Q7889') || classes.some((id) => unsupportedClasses.has(id))) return null;
  const labels = entity.labels ?? {};
  const name = [labels.en?.value, ...Object.keys(labels).sort().map((lang) => labels[lang].value), fallback]
    .map((label) => label?.trim())
    .find((label) => label && [...label].length <= 200);
  if (!name) return null;
  const [mainGenre = 'other', ...extraGenres] = mapClaims(claims(entity, 'P136'), genres);
  return { qid: entity.id, name, mainGenre, extraGenres, platforms: mapClaims(claims(entity, 'P400'), platforms) };
}

interface WikidataResponse {
  error?: unknown;
  search?: { id: string; label?: string }[];
  entities?: Record<string, Entity>;
  redirects?: { from: string; to: string }[];
}

export class WikidataUnavailable extends Error {
  constructor() {
    super('wikidata_unavailable');
  }
}

export function wikidata(fetcher: typeof fetch = fetch) {
  async function request(params: Record<string, string>, signal: AbortSignal): Promise<WikidataResponse> {
    const url = new URL(api);
    url.search = new URLSearchParams({ format: 'json', maxlag: '5', ...params }).toString();
    try {
      const response = await fetcher(url, {
        signal,
        redirect: 'error',
        headers: { 'User-Agent': 'GameTutor/0.3 (video game catalogue; gametutor)' },
      });
      if (!response.ok) throw new WikidataUnavailable();
      const data = await response.json() as WikidataResponse;
      if (!data || data.error) throw new WikidataUnavailable();
      return data;
    } catch {
      throw new WikidataUnavailable();
    }
  }

  async function details(ids: string[], signal: AbortSignal) {
    const response = await request({
      action: 'wbgetentities', ids: ids.join('|'), props: 'labels|claims', redirects: 'yes',
    }, signal);
    if (!response.entities || typeof response.entities !== 'object') throw new WikidataUnavailable();
    const entities = response.entities;
    const redirects = new Map(response.redirects?.map(({ from, to }) => [from, to]));
    return (id: string) => entities[redirects.get(id) ?? id] ?? entities[id];
  }

  return {
    async search(query: string) {
      query = query.trim();
      if (!query || [...query].length > maxQueryLength) return [];
      const signal = AbortSignal.timeout(5000);
      const response = await request({
        action: 'wbsearchentities', search: query, language: 'en', uselang: 'en', type: 'item', limit: String(limit),
      }, signal);
      if (!Array.isArray(response.search)) throw new WikidataUnavailable();
      const matches = new Map(response.search.slice(0, limit)
        .filter((result) => isQid(result.id)).map(({ id, label }) => [id, label]));
      if (!matches.size) return [];
      const find = await details([...matches.keys()], signal);
      const games = new Map<string, WikidataGame>();
      for (const [id, label] of matches) {
        const game = mapEntity(find(id), label);
        if (game && !games.has(game.qid)) games.set(game.qid, game);
      }
      return [...games.values()];
    },
    async game(qid: string) {
      if (!isQid(qid)) return null;
      const find = await details([qid], AbortSignal.timeout(5000));
      return mapEntity(find(qid));
    },
  };
}
