import { Injectable, signal } from '@angular/core';

export type SessionStatus = 'unknown' | 'signedOut' | 'joining' | 'member' | 'suspended' | 'admin' | 'detailsUnavailable';

export interface SessionState {
  status: SessionStatus;
  userId?: string;
  email?: string;
  pseudonym?: string;
  suspensionReason?: string;
}

@Injectable({ providedIn: 'root' })
export class SessionService {
  readonly state = signal<SessionState>({ status: 'unknown' }).asReadonly();

  async refresh(): Promise<SessionState> {
    return this.state();
  }

  async signOut(): Promise<void> {}
}
