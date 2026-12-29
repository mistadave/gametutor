// Test double for components that read or update the current session.

import { computed, signal } from '@angular/core';

import type { SessionState } from './session.service';

export class FakeSessionService {
  private readonly current = signal<SessionState>({ status: 'signedOut' });
  readonly state = this.current.asReadonly();
  private readonly pendingFor = signal<string | undefined>(undefined);
  readonly passwordPending = computed(() => {
    const { userId } = this.current();
    return userId !== undefined && this.pendingFor() === userId;
  });
  refreshCalls = 0;
  signOutCalls = 0;

  set(state: SessionState): void {
    this.current.set(state);
  }

  markPasswordPending(): void {
    this.pendingFor.set(this.current().userId);
  }

  clearPasswordPending(): void {
    this.pendingFor.set(undefined);
  }

  async refresh(): Promise<SessionState> {
    this.refreshCalls++;
    return this.state();
  }

  async signOut(): Promise<void> {
    this.signOutCalls++;
    this.clearPasswordPending();
    this.set({ status: 'signedOut' });
  }
}
