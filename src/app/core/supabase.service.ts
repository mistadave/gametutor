import { Injectable } from '@angular/core';
import type { SupabaseClient } from '@supabase/supabase-js';

import type { Database } from './database.types';

export interface AppConfig {
  supabaseUrl: string;
  supabasePublishableKey: string;
}

/** Where the browser keeps the session. The default name would depend on the backend's address. */
export const SESSION_STORAGE_KEY = 'gametutor-auth';

/**
 * Owns the single Supabase client. It is created on first use from config.json,
 * so one build works with any backend and a failure reaches the caller as an error.
 */
@Injectable({ providedIn: 'root' })
export class SupabaseService {
  private client?: Promise<SupabaseClient<Database>>;

  getClient(signal?: AbortSignal): Promise<SupabaseClient<Database>> {
    this.client ??= this.create(signal).catch((error: unknown) => {
      // Forget the failure, so that the next call tries again.
      this.client = undefined;
      throw error;
    });
    return this.client;
  }

  private async create(signal?: AbortSignal): Promise<SupabaseClient<Database>> {
    const response = await fetch('config.json', { cache: 'no-store', signal });
    if (!response.ok) {
      throw new Error(`config.json could not be loaded: status ${response.status}`);
    }
    const config = (await response.json()) as Partial<AppConfig>;
    if (!config.supabaseUrl || !config.supabasePublishableKey) {
      throw new Error('config.json needs supabaseUrl and supabasePublishableKey');
    }
    // Loaded here, so that supabase-js stays out of the initial bundle.
    const { createClient } = await import('@supabase/supabase-js');
    return createClient<Database>(config.supabaseUrl, config.supabasePublishableKey, {
      auth: { storageKey: SESSION_STORAGE_KEY },
    });
  }
}
