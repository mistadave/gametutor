import { Injectable } from '@angular/core';

export interface AppConfig {
  supabaseUrl: string;
  supabasePublishableKey: string;
  privacyContact: string;
}

@Injectable({ providedIn: 'root' })
export class AppConfigService {
  async load(_signal?: AbortSignal): Promise<Partial<AppConfig>> {
    return {};
  }
}
