import { Injectable } from '@angular/core';

/** The settings of one installation, given when it runs and not when it is built. */
export interface AppConfig {
  supabaseUrl: string;
  supabasePublishableKey: string;
  /** Shown in the privacy notice. Empty until whoever runs the portal sets it. */
  privacyContact: string;
}

/** Reads config.json. Kept apart from the backend client, so a page can do without supabase-js. */
@Injectable({ providedIn: 'root' })
export class AppConfigService {
  /** Reads the file each time, so that a corrected one counts at the next attempt. */
  async load(signal?: AbortSignal): Promise<Partial<AppConfig>> {
    const response = await fetch('config.json', { cache: 'no-store', signal });
    if (!response.ok) {
      throw new Error(`config.json could not be loaded: status ${response.status}`);
    }
    return (await response.json()) as Partial<AppConfig>;
  }
}
