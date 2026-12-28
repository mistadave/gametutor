import { Injectable } from '@angular/core';

export interface CreatedLink {
  tokenHash: string;
  type: 'invite' | 'recovery';
  joined: boolean;
  earlier: boolean;
}

export type MembersProblem = 'alreadyMember' | 'notAdmin' | 'noSuchAccount' | 'invalidRequest' | 'unreachable';

export class MembersError extends Error {
  constructor(readonly problem: MembersProblem) {
    super(problem);
    this.name = 'MembersError';
  }
}

@Injectable({ providedIn: 'root' })
export class MembersApi {
  createInvite(_email: string): Promise<CreatedLink> {
    return Promise.reject(new Error('not implemented'));
  }

  createRecovery(_userId: string): Promise<CreatedLink> {
    return Promise.reject(new Error('not implemented'));
  }
}
