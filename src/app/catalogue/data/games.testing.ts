// Test data for the catalogue. Import this from spec files only.

import { Game } from '../model/game';

/** Made-up entries around the edge cases, in the order GamesApi returns them. */
export const EXAMPLE_GAMES: Game[] = [
  {
    id: 'baldurs-gate-3-id',
    slug: 'baldurs-gate-3',
    name: "Baldur's Gate 3",
    mainGenre: 'rpg',
    extraGenres: ['strategy'],
    platforms: ['pc', 'playstation', 'xbox'],
    provider: 'wikidata',
    providerId: 'Q64441774',
  },
  {
    // From another game list than the rest.
    id: 'celeste-id',
    slug: 'celeste',
    name: 'Celeste',
    mainGenre: 'platformer',
    extraGenres: [],
    platforms: ['pc', 'nintendo'],
    provider: 'igdb',
    providerId: '26226',
  },
  // Two games with the same name, told apart by their slugs.
  {
    id: 'doom-id',
    slug: 'doom',
    name: 'Doom',
    mainGenre: 'shooter',
    extraGenres: [],
    platforms: ['pc'],
    provider: 'wikidata',
    providerId: 'Q1001',
  },
  {
    id: 'doom-2016-id',
    slug: 'doom-2016',
    name: 'Doom',
    mainGenre: 'shooter',
    extraGenres: ['action'],
    platforms: ['pc', 'playstation', 'xbox', 'nintendo'],
    provider: 'wikidata',
    providerId: 'Q1002',
  },
  {
    // Neither extra genres nor platforms.
    id: 'mystery-game-id',
    slug: 'mystery-game',
    name: 'Mystery Game',
    mainGenre: 'other',
    extraGenres: [],
    platforms: [],
    provider: 'wikidata',
    providerId: 'Q1003',
  },
  {
    id: 'pokemon-go-id',
    slug: 'pokemon-go',
    name: 'Pokémon Go',
    mainGenre: 'adventure',
    extraGenres: [],
    platforms: ['mobile'],
    provider: 'wikidata',
    providerId: 'Q1004',
  },
  {
    // Two extra genres, not in the order of the genre list.
    id: 'the-legend-of-zelda-breath-of-the-wild-id',
    slug: 'the-legend-of-zelda-breath-of-the-wild',
    name: 'The Legend of Zelda: Breath of the Wild',
    mainGenre: 'adventure',
    extraGenres: ['rpg', 'action'],
    platforms: ['nintendo'],
    provider: 'wikidata',
    providerId: 'Q17185964',
  },
];

/** Stands in for GamesApi in component tests. By default it answers with the example games. */
export class FakeGamesApi {
  /** How often the games were asked for. */
  calls = 0;
  private next: () => Promise<Game[]> = () => Promise.resolve(EXAMPLE_GAMES);

  answer(games: Game[]): void {
    this.next = () => Promise.resolve(games);
  }

  fail(error = new Error('the database does not answer')): void {
    this.next = () => Promise.reject(error);
  }

  /** The next calls stay without an answer. */
  wait(): void {
    this.next = () => new Promise<Game[]>(() => undefined);
  }

  listGames(): Promise<Game[]> {
    this.calls++;
    return this.next();
  }

  // The calls of the admin. A test that is about them puts a spy on them.
  listHiddenGames(_abortSignal: AbortSignal): Promise<Game[]> {
    return Promise.resolve([]);
  }

  hiddenGame(_slug: string, _abortSignal: AbortSignal): Promise<Game | null> {
    return Promise.resolve(null);
  }

  setGameHidden(_id: string, _hidden: boolean): Promise<void> {
    return Promise.resolve();
  }
}
