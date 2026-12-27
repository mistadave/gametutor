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

describe('filterGames by name', () => {
  it('filters from the first character', () => {
    expect(slugs({ q: 'b' })).toEqual(['baldurs-gate-3', 'the-legend-of-zelda-breath-of-the-wild']);
  });

  it('ignores upper and lower case', () => {
    expect(slugs({ q: 'ELDEN' })).toEqual(['elden-ring']);
  });

  it('ignores apostrophes, typed or not', () => {
    for (const q of ['baldurs', 'baldur’s', "Baldur's"]) {
      expect(slugs({ q })).withContext(q).toEqual(['baldurs-gate-3']);
    }
  });

  it('ignores accents, on both sides', () => {
    expect(slugs({ q: 'pokemon' })).toEqual(['pokemon-go']);
    expect(slugs({ q: 'pokémon' })).toEqual(['pokemon-go']);
  });

  it('ignores surrounding spaces, but not those inside', () => {
    expect(slugs({ q: '  zelda ' })).toEqual(['the-legend-of-zelda-breath-of-the-wild']);
    expect(slugs({ q: 'eldenring' })).toEqual([]);
  });

  it('returns all games for an empty text or only spaces, and counts neither as active', () => {
    for (const q of ['', '   ']) {
      expect(filterGames(GAMES, filter({ q }))).toEqual(GAMES);
      expect(isFilterActive(filter({ q }))).withContext(`"${q}"`).toBeFalse();
    }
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

  it('finds a genre among the extra genres', () => {
    expect(slugs({ genres: ['strategy'] })).toEqual(['baldurs-gate-3']);
  });

  it('wants a hit in every group and in the name', () => {
    expect(slugs({ genres: ['rpg', 'shooter'], platforms: ['nintendo'] })).toEqual([
      'doom-2016',
      'the-legend-of-zelda-breath-of-the-wild',
    ]);
    expect(slugs({ q: 'doom', genres: ['rpg', 'shooter'], platforms: ['nintendo'] })).toEqual(['doom-2016']);
  });

  it('leaves out a game without platforms as soon as a platform is asked for', () => {
    expect(slugs({ genres: ['other'] })).toEqual(['mystery-game']);
    expect(slugs({ genres: ['other'], platforms: ['pc'] })).toEqual([]);
  });

  it('counts a genre the app does not know as Other, as the tile shows it', () => {
    const unknown = { ...ELDEN_RING, mainGenre: 'survival' as Game['mainGenre'], extraGenres: [] };

    expect(slugs({ genres: ['other'] }, [unknown])).toEqual(['elden-ring']);
    expect(offeredGenres([unknown], filter()).map((genre) => genre.value)).toEqual(['other']);
  });

  it('is active with a genre, a platform or a name', () => {
    expect(isFilterActive(filter())).toBeFalse();
    expect(isFilterActive(filter({ q: 'a' }))).toBeTrue();
    expect(isFilterActive(filter({ genres: ['rpg'] }))).toBeTrue();
    expect(isFilterActive(filter({ platforms: ['pc'] }))).toBeTrue();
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

  it('keeps selected values that no game has', () => {
    const selected = filter({ genres: ['puzzle'], platforms: ['mobile'] });

    expect(values(offeredGenres(celeste, selected))).toEqual(['platformer', 'puzzle']);
    expect(values(offeredPlatforms(celeste, selected))).toEqual(['pc', 'nintendo', 'mobile']);
  });

  it('does not narrow the offer by what is selected', () => {
    expect(values(offeredPlatforms(GAMES, filter({ platforms: ['mobile'] })))).toEqual([
      'pc',
      'playstation',
      'xbox',
      'nintendo',
      'mobile',
    ]);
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

  it('writes null for empty entries, so that they leave the address', () => {
    expect(toQueryParams(filter())).toEqual({ q: null, genre: null, platform: null });
  });
});
