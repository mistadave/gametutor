import { convertToParamMap } from '@angular/router';

import { EXAMPLE_GAMES } from '../data/games.testing';
import {
  filterGames,
  GameFilter,
  isFilterActive,
  normalise,
  offeredGenres,
  offeredPlatforms,
  readFilter,
  toQueryParams,
} from './filter-games';
import type { Game } from './game';

const ELDEN_RING: Game = {
  id: 'elden-ring-id',
  slug: 'elden-ring',
  name: 'Elden Ring',
  mainGenre: 'rpg',
  extraGenres: ['action'],
  platforms: ['pc', 'playstation', 'xbox'],
  provider: 'wikidata',
  providerId: 'Q64826862',
};

const GAMES = [...EXAMPLE_GAMES, ELDEN_RING];

function filter(part: Partial<GameFilter> = {}): GameFilter {
  return { q: '', genres: [], platforms: [], ...part };
}

const slugs = (part: Partial<GameFilter>, games = GAMES) =>
  filterGames(games, filter(part)).map((game) => game.slug);

describe('normalise', () => {
  it('drops case, accents, apostrophes and surrounding spaces', () => {
    expect(normalise("  Baldur's Gate 3 ")).toBe('baldurs gate 3');
    expect(normalise('Baldur’s ‘Gate’ ʼ3` ´')).toBe('baldurs gate 3');
    expect(normalise('Pokémon GO')).toBe('pokemon go');
  });
});

describe('filterGames by genre and platform', () => {
  it('takes any of the genres of one group', () => {
    expect(slugs({ genres: ['platformer', 'adventure'] })).toEqual([
      'celeste',
      'pokemon-go',
      'the-legend-of-zelda-breath-of-the-wild',
    ]);
  });

  it('wants a hit in every group and in the name', () => {
    expect(slugs({ genres: ['rpg', 'shooter'], platforms: ['nintendo'] })).toEqual([
      'doom-2016',
      'the-legend-of-zelda-breath-of-the-wild',
    ]);
    expect(slugs({ q: 'doom', genres: ['rpg', 'shooter'], platforms: ['nintendo'] })).toEqual(['doom-2016']);
  });
});

describe('offered filter values', () => {
  const values = (infos: { value: string }[]) => infos.map((info) => info.value);
  const celeste = GAMES.filter((game) => game.slug === 'celeste');

  it('offers only what at least one game has, main or extra genre, in the fixed order', () => {
    expect(values(offeredGenres(GAMES, filter()))).toEqual([
      'action',
      'adventure',
      'platformer',
      'rpg',
      'shooter',
      'strategy',
      'other',
    ]);
    expect(values(offeredPlatforms(celeste, filter()))).toEqual(['pc', 'nintendo']);
  });
});

describe('the filter in the address', () => {
  it('reads the text and the values, in the fixed order', () => {
    const params = convertToParamMap({ q: ' zelda ', genre: ['shooter', 'rpg'], platform: 'pc' });

    expect(readFilter(params)).toEqual({ q: ' zelda ', genres: ['rpg', 'shooter'], platforms: ['pc'] });
  });

  it('ignores values it does not know', () => {
    const params = convertToParamMap({ genre: ['nonsense', 'RPG', 'rpg', 'rpg'], platform: 'amiga' });

    expect(readFilter(params)).toEqual(filter({ genres: ['rpg'] }));
    expect(isFilterActive(readFilter(convertToParamMap({ genre: 'nonsense' })))).toBeFalse();
  });

  it('writes q, genre and platform in this order, with the text as typed', () => {
    const params = toQueryParams(filter({ q: 'age of ', genres: ['rpg'], platforms: ['pc', 'xbox'] }));

    expect(Object.keys(params)).toEqual(['q', 'genre', 'platform']);
    expect(params).toEqual({ q: 'age of ', genre: ['rpg'], platform: ['pc', 'xbox'] });
  });
});
