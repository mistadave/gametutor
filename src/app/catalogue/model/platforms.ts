import { Constants } from '@core/database.types';

import type { Game, Platform } from './game';

export interface PlatformInfo {
  value: Platform;
  label: string;
}

/** A platform that is new in the database breaks the build until it is named here. */
const LABELS: Record<Platform, string> = {
  pc: 'PC',
  playstation: 'PlayStation',
  xbox: 'Xbox',
  nintendo: 'Nintendo',
  mobile: 'Mobile',
};

/** All platforms in the order of the database. */
export const PLATFORMS: readonly PlatformInfo[] = Constants.public.Enums.platform.map((value) => ({
  value,
  label: LABELS[value],
}));

/** The platforms of a game, in the fixed order. Values the app does not know are left out. */
export const platformInfos = (game: Pick<Game, 'platforms'>): PlatformInfo[] =>
  PLATFORMS.filter((platform) => game.platforms.includes(platform.value));
