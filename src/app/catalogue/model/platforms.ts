import type { Game, Platform } from './game';

export interface PlatformInfo {
  value: Platform;
  label: string;
}

export const PLATFORMS: readonly PlatformInfo[] = [];

export const platformInfos = (_game: Game): PlatformInfo[] => [];
