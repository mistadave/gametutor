import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

import type { Database } from './database.types';

export interface AppConfig {
  supabaseUrl: string;
  supabasePublishableKey: string;
}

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
    return createClient<Database>(config.supabaseUrl, config.supabasePublishableKey);
  }
}
