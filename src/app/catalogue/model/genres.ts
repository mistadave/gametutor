import { Constants } from '@core/database.types';
import type { IconName } from '@shared/ui/icon/icons';

import type { Game, Genre } from './game';

export interface GenreInfo {
  value: Genre;
  label: string;
  /** The design token of the genre, ready for a style binding. */
  color: string;
  icon: IconName;
}

/** A genre that is new in the database breaks the build until it is described here. */
const DESCRIPTIONS: Record<Genre, Omit<GenreInfo, 'value' | 'color'>> = {
  action: { label: 'Action', icon: 'zap' },
  adventure: { label: 'Adventure', icon: 'map' },
  mmo: { label: 'MMO', icon: 'users' },
  moba: { label: 'MOBA', icon: 'crown' },
  platformer: { label: 'Platformer', icon: 'human-arms-up' },
  puzzle: { label: 'Puzzle', icon: 'blocks' },
  racing: { label: 'Racing', icon: 'car' },
  rpg: { label: 'RPG', icon: 'sword' },
  sandbox: { label: 'Sandbox', icon: 'box' },
  shooter: { label: 'Shooter', icon: 'target' },
  simulation: { label: 'Simulation', icon: 'sliders' },
  sports: { label: 'Sports', icon: 'trophy' },
  strategy: { label: 'Strategy', icon: 'castle' },
  other: { label: 'Other', icon: 'gamepad' },
};

function describe(value: Genre): GenreInfo {
  return { value, color: `var(--genre-${value})`, ...DESCRIPTIONS[value] };
}

/** All genres in the order of the database: alphabetical, "Other" last. */
export const GENRES: readonly GenreInfo[] = Constants.public.Enums.genre.map(describe);

const BY_VALUE = new Map<string, GenreInfo>(GENRES.map((genre) => [genre.value, genre]));
const OTHER = describe('other');

export const genreInfo = (value: string): GenreInfo => BY_VALUE.get(value) ?? OTHER;

/** The main genre, then the extra genres in the fixed order, for example 'RPG, Strategy'. */
export const genreLabels = (game: Pick<Game, 'mainGenre' | 'extraGenres'>): string => {
  const main = genreInfo(game.mainGenre);
  const extras = new Set(game.extraGenres.map((value) => genreInfo(value).value));
  extras.delete(main.value);
  return [main, ...GENRES.filter((genre) => extras.has(genre.value))].map((genre) => genre.label).join(', ');
};
