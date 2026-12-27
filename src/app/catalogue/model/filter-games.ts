import type { ParamMap, Params } from '@angular/router';

import type { Game, Genre, Platform } from './game';
import type { GenreInfo } from './genres';
import type { PlatformInfo } from './platforms';

/** What the visitor asked for. It lives in the address and nowhere else. */
export interface GameFilter {
  q: string;
  genres: Genre[];
  platforms: Platform[];
}

export const normalise = (text: string): string => text;
export const filterGames = (games: Game[], _filter: GameFilter): Game[] => games;
export const isFilterActive = (_filter: GameFilter): boolean => false;
export const offeredGenres = (_games: Game[], _filter: GameFilter): GenreInfo[] => [];
export const offeredPlatforms = (_games: Game[], _filter: GameFilter): PlatformInfo[] => [];
export const readFilter = (_params: ParamMap): GameFilter => ({ q: '', genres: [], platforms: [] });
export const toQueryParams = (_filter: GameFilter): Params => ({});
