import type { ParamMap, Params } from '@angular/router';

import { Constants } from '@core/database.types';
import type { Game, Genre, Platform } from './game';
import { genreInfo, GenreInfo, GENRES } from './genres';
import { PlatformInfo, PLATFORMS } from './platforms';

/** What the visitor asked for. It lives in the address and nowhere else. */
export interface GameFilter {
  q: string;
  genres: Genre[];
  platforms: Platform[];
  sort?: GameSort;
}

export type GameSort = 'popular' | 'trending';

export const readSort = (value: string | null): GameSort | undefined =>
  value === 'popular' || value === 'trending' ? value : undefined;

/** A text as search compares it: without case, accents, apostrophes and surrounding spaces. */
export const normalise = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\p{M}'’‘ʼ`´]/gu, '')
    .toLowerCase()
    .trim();

/** Main and extra genres as the tile names them, so that an unknown one counts as Other. */
const genresOf = (game: Game): Genre[] =>
  [game.mainGenre, ...game.extraGenres].map((value) => genreInfo(value).value);

/** "Or" within genres and within platforms, "and" between the two and the text. */
export const filterGames = (games: Game[], { q, genres, platforms }: GameFilter): Game[] => {
  const text = normalise(q);
  return games.filter(
    (game) =>
      normalise(game.name).includes(text) &&
      (!genres.length || genresOf(game).some((genre) => genres.includes(genre))) &&
      (!platforms.length || game.platforms.some((platform) => platforms.includes(platform))),
  );
};

export const isFilterActive = ({ q, genres, platforms }: GameFilter): boolean =>
  normalise(q) !== '' || genres.length > 0 || platforms.length > 0;

/** The genres that at least one game has, and the selected ones. */
export const offeredGenres = (games: Game[], filter: GameFilter): GenreInfo[] => {
  const offered = new Set([...games.flatMap(genresOf), ...filter.genres]);
  return GENRES.filter((genre) => offered.has(genre.value));
};

/** The platforms that at least one game has, and the selected ones. */
export const offeredPlatforms = (games: Game[], filter: GameFilter): PlatformInfo[] => {
  const offered = new Set([...games.flatMap((game) => game.platforms), ...filter.platforms]);
  return PLATFORMS.filter((platform) => offered.has(platform.value));
};

// Only readFilter and toQueryParams know the names of the parameters.

/** Anyone can write an address, so only values of the database enums pass, in their order. */
export const readFilter = (params: ParamMap): GameFilter => {
  const sort = readSort(params.get('sort'));
  return {
    q: params.get('q') ?? '',
    genres: Constants.public.Enums.genre.filter((genre) => params.getAll('genre').includes(genre)),
    platforms: Constants.public.Enums.platform.filter((platform) =>
      params.getAll('platform').includes(platform),
    ),
    ...(sort ? { sort } : {}),
  };
};

/** The keys are in the order of the address. `null` takes a parameter out of it. */
export const toQueryParams = ({ q, genres, platforms, sort }: GameFilter): Params => ({
  q: q || null,
  genre: genres.length ? genres : null,
  platform: platforms.length ? platforms : null,
  ...(sort ? { sort } : {}),
});
