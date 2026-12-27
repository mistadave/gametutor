import type { IconName } from '@shared/ui/icon/icons';

import type { Game, Genre } from './game';

export interface GenreInfo {
  value: Genre;
  label: string;
  color: string;
  icon: IconName;
}

export const GENRES: readonly GenreInfo[] = [];

export const genreInfo = (_value: string): GenreInfo => ({ value: 'other', label: '', color: '', icon: 'gamepad' });

export const genreLabels = (_game: Game): string => '';
