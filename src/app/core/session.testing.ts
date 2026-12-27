// Test double for components that read or update the current session.

import { signal } from '@angular/core';

import type { SessionState } from './session.service';

export class FakeSessionService {
  private readonly current = signal<SessionState>({ status: 'signedOut' });
  readonly state = this.current.asReadonly();
  refreshCalls = 0;
  signOutCalls = 0;

  set(state: SessionState): void {
    this.current.set(state);
  }

  async refresh(): Promise<SessionState> {
    this.refreshCalls++;
    return this.state();
  }

  async signOut(): Promise<void> {
    this.signOutCalls++;
    this.set({ status: 'signedOut' });
  }
}
