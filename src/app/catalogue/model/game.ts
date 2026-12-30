import type { Database } from '@core/database.types';

export type Genre = Database['public']['Enums']['genre'];
export type Platform = Database['public']['Enums']['platform'];

/** A game as the app shows it. */
export interface Game {
  /** The ID in the own database, which the admin's changes take. */
  id: string;
  slug: string;
  name: string;
  mainGenre: Genre;
  extraGenres: Genre[];
  platforms: Platform[];
  /** The game list the entry comes from, such as `wikidata`, and its ID there. */
  provider: string;
  providerId: string;
}
