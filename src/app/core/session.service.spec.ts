import { fakeAsync, flushMicrotasks, TestBed, tick } from '@angular/core/testing';
import { createClient } from '@supabase/supabase-js';
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';

import { PASSWORD_PENDING_KEY, SessionService } from './session.service';
import type { SessionState } from './session.service';
import { SESSION_STORAGE_KEY, SupabaseService } from './supabase.service';

const USER = { id: 'member-1', email: 'member@example.com' };
const SESSION = { user: USER } as Session;
const MEMBER = { joined: true, is_admin: false, pseudonym: 'PlayerOne', suspension_reason: null };

function account(row: object | null = MEMBER) {
  return { data: row ? [row] : [], error: null, status: 200 };
}

function changeStorage(value: string | null): void {
  if (value === null) {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } else {
    localStorage.setItem(SESSION_STORAGE_KEY, value);
  }
  window.dispatchEvent(new StorageEvent('storage', {
    key: SESSION_STORAGE_KEY, newValue: value, storageArea: localStorage,
  }));
}

function setup(stored = true) {
  if (stored) localStorage.setItem(SESSION_STORAGE_KEY, 'stored');
  const reply = jasmine.createSpy('account').and.resolveTo(account());
  const getSession = jasmine.createSpy('getSession').and.resolveTo({ data: { session: SESSION }, error: null });
  const signOut = jasmine.createSpy('signOut').and.resolveTo({ error: null });
  const subscription = { unsubscribe: jasmine.createSpy('unsubscribe') };
  let onAuthChange: ((event: AuthChangeEvent, session: Session | null) => void) | undefined;
  const client = {
    auth: {
      getSession,
      signOut,
      onAuthStateChange: (callback: typeof onAuthChange) => {
        onAuthChange = callback;
        return { data: { subscription } };
      },
    },
    rpc: jasmine.createSpy('rpc').and.returnValue({ abortSignal: () => ({ retry: reply }) }),
  };
  const getClient = jasmine.createSpy('getClient').and.resolveTo(client);
  TestBed.configureTestingModule({ providers: [{ provide: SupabaseService, useValue: { getClient } }] });
  return {
    service: TestBed.inject(SessionService),
    getClient, getSession, signOut, reply,
    authChange: (event: AuthChangeEvent, session: Session | null) => onAuthChange?.(event, session),
  };
}

describe('SessionService', () => {
  const clearStorage = () => {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    localStorage.removeItem(PASSWORD_PENDING_KEY);
  };
  beforeEach(clearStorage);
  afterEach(clearStorage);

  it('marks the signed-in person as waiting for a new password, with the user id only', fakeAsync(() => {
    const { service } = setup();
    flushMicrotasks();
    expect(service.passwordPending()).toBeFalse();
    service.markPasswordPending();
    expect(service.passwordPending()).toBeTrue();
    expect(localStorage.getItem(PASSWORD_PENDING_KEY)).toBe(USER.id);

    service.clearPasswordPending();
    expect(service.passwordPending()).toBeFalse();
    expect(localStorage.getItem(PASSWORD_PENDING_KEY)).toBeNull();
  }));

  it('still knows the mark after a reload', fakeAsync(() => {
    localStorage.setItem(PASSWORD_PENDING_KEY, USER.id);
    const { service } = setup();
    flushMicrotasks();
    expect(service.passwordPending()).toBeTrue();
  }));

  it('does not apply the mark of one person to another', fakeAsync(() => {
    localStorage.setItem(PASSWORD_PENDING_KEY, 'somebody-else');
    const { service } = setup();
    flushMicrotasks();
    expect(service.passwordPending()).toBeFalse();
  }));

  it('marks the person although the account could not be loaded yet', fakeAsync(() => {
    const { service, reply } = setup();
    reply.and.resolveTo({ data: null, error: { message: 'network unavailable' }, status: 0 });
    flushMicrotasks();
    service.markPasswordPending();
    expect(localStorage.getItem(PASSWORD_PENDING_KEY)).toBe(USER.id);
  }));

  it('marks nobody while nobody is signed in', () => {
    const { service } = setup(false);
    service.markPasswordPending();
    expect(localStorage.getItem(PASSWORD_PENDING_KEY)).toBeNull();
  });

  it('forgets the mark on sign-out', fakeAsync(() => {
    const { service } = setup();
    flushMicrotasks();
    service.markPasswordPending();
    void service.signOut();
    flushMicrotasks();
    expect(localStorage.getItem(PASSWORD_PENDING_KEY)).toBeNull();
  }));

  it('is signed out immediately without a stored session and never loads the client', fakeAsync(() => {
    const { service, getClient } = setup(false);
    expect(service.state()).toEqual({ status: 'signedOut' });
    void service.refresh();
    flushMicrotasks();
    expect(getClient).not.toHaveBeenCalled();
  }));

  it('treats inaccessible browser storage as signed out', () => {
    spyOn(Storage.prototype, 'getItem').and.throwError('Storage denied');
    const { service, getClient } = setup(false);
    expect(service.state().status).toBe('signedOut');
    expect(getClient).not.toHaveBeenCalled();
  });

  const states: { name: string; row: object; expected: SessionState }[] = [
    { name: 'joining', row: { ...MEMBER, joined: false, is_admin: true, pseudonym: null }, expected: { status: 'joining', userId: USER.id, email: USER.email } },
    { name: 'member', row: MEMBER, expected: { status: 'member', userId: USER.id, email: USER.email, pseudonym: 'PlayerOne' } },
    { name: 'suspended', row: { ...MEMBER, suspension_reason: 'Reason' }, expected: { status: 'suspended', userId: USER.id, email: USER.email, pseudonym: 'PlayerOne', suspensionReason: 'Reason' } },
    { name: 'admin', row: { ...MEMBER, is_admin: true }, expected: { status: 'admin', userId: USER.id, email: USER.email, pseudonym: 'PlayerOne' } },
  ];

  for (const { name, row, expected } of states) {
    it(`starts unknown with a stored session and recognises the ${name} account`, fakeAsync(() => {
      const { service, reply, signOut } = setup();
      reply.and.resolveTo(account(row));
      expect(service.state()).toEqual({ status: 'unknown' });
      flushMicrotasks();
      expect(service.state()).toEqual(expected);
      expect(signOut).not.toHaveBeenCalled();
    }));
  }

  it('keeps the stored session when the account request runs out of time', fakeAsync(() => {
    const { service, reply } = setup();
    reply.and.returnValue(new Promise(() => undefined));
    tick(9_999);
    expect(service.state().status).toBe('unknown');
    tick(1);
    expect(service.state().status).toBe('detailsUnavailable');
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).not.toBeNull();
  }));

  it('keeps the stored session when the session refresh runs out of time', fakeAsync(() => {
    const { service, getSession } = setup();
    getSession.and.returnValue(new Promise(() => undefined));
    tick(10_000);
    expect(service.state().status).toBe('detailsUnavailable');
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).not.toBeNull();
  }));

  it('keeps the stored session when the account request reports a network error', fakeAsync(() => {
    const { service, reply } = setup();
    reply.and.resolveTo({ data: null, error: { message: 'network unavailable' }, status: 0 });
    flushMicrotasks();
    expect(service.state().status).toBe('detailsUnavailable');
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).not.toBeNull();
  }));

  it('keeps the stored session when refreshing the session reports a network error', fakeAsync(() => {
    const { service, getSession } = setup();
    getSession.and.resolveTo({ data: { session: null }, error: { status: 0 } });
    flushMicrotasks();
    expect(service.state().status).toBe('detailsUnavailable');
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).not.toBeNull();
  }));

  it('signs out locally when the account was deleted', fakeAsync(() => {
    const { service, reply, signOut } = setup();
    reply.and.resolveTo(account(null));
    flushMicrotasks();
    expect(service.state().status).toBe('signedOut');
    expect(signOut).toHaveBeenCalledOnceWith({ scope: 'local' });
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  }));

  it('signs out locally when the account request refuses the stored session', fakeAsync(() => {
    const { service, reply, signOut } = setup();
    reply.and.resolveTo({ data: null, error: { message: 'unauthorised' }, status: 401 });
    flushMicrotasks();
    expect(service.state().status).toBe('signedOut');
    expect(signOut).toHaveBeenCalledOnceWith({ scope: 'local' });
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  }));

  it('signs out locally when authentication refuses the stored session', fakeAsync(() => {
    const { service, getSession, reply } = setup();
    getSession.and.resolveTo({ data: { session: null }, error: { status: 401 } });
    flushMicrotasks();
    expect(service.state().status).toBe('signedOut');
    expect(reply).not.toHaveBeenCalled();
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  }));

  it('signs out when the client finds no valid session', fakeAsync(() => {
    const { service, getSession, reply } = setup();
    getSession.and.resolveTo({ data: { session: null }, error: null });
    flushMicrotasks();
    expect(service.state().status).toBe('signedOut');
    expect(reply).not.toHaveBeenCalled();
  }));

  it('clears the stored session even when the real client cannot reach the server', async () => {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({
      access_token: 'fixture', refresh_token: 'fixture', user: USER,
      expires_at: Math.floor(Date.now() / 1_000) + 3_600,
    }));
    const fetch = jasmine.createSpy('fetch').and.callFake((input: RequestInfo | URL) => {
      if (new URL(String(input)).pathname.endsWith('/logout')) {
        return Promise.reject(new TypeError('offline'));
      }
      return Promise.resolve(Response.json([MEMBER]));
    });
    const client = createClient('https://backend.test', 'fixture', {
      auth: { autoRefreshToken: false, detectSessionInUrl: false, storageKey: SESSION_STORAGE_KEY },
      global: { fetch },
    });
    TestBed.configureTestingModule({ providers: [{ provide: SupabaseService, useValue: {
      getClient: () => Promise.resolve(client),
    } }] });
    const service = TestBed.inject(SessionService);
    await service.refresh();

    await expectAsync(service.signOut()).toBeResolved();

    expect(service.state()).toEqual({ status: 'signedOut' });
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    const logout = fetch.calls.allArgs().map(([input]) => new URL(String(input)))
      .find((url) => url.pathname.endsWith('/logout'));
    expect(logout?.searchParams.get('scope')).toBe('local');
  });

  it('follows a sign-in from another tab before the client was loaded', fakeAsync(() => {
    const { service, getClient } = setup(false);
    changeStorage('stored');
    tick();
    expect(getClient).toHaveBeenCalledTimes(1);
    expect(service.state().status).toBe('member');
  }));

  it('follows a sign-out from another tab after the client was loaded', fakeAsync(() => {
    const { service, authChange } = setup();
    flushMicrotasks();
    authChange('SIGNED_OUT', null);
    expect(service.state()).toEqual({ status: 'signedOut' });
  }));

  it('follows a recovery link used in another tab after signing out here', fakeAsync(() => {
    const { service, authChange } = setup();
    flushMicrotasks();
    authChange('SIGNED_OUT', null);
    // What auth-js passes on for a recovery link, instead of SIGNED_IN.
    authChange('PASSWORD_RECOVERY', SESSION);
    tick();
    expect(service.state().status).toBe('member');
  }));

  it('does not query the account again for a repeated sign-in for the same person', fakeAsync(() => {
    const { service, reply, authChange } = setup();
    flushMicrotasks();
    expect(service.state().status).toBe('member');
    authChange('SIGNED_IN', SESSION);
    tick();
    expect(reply).toHaveBeenCalledTimes(1);
  }));

  it('lets an explicit sign-in refresh use one account request', fakeAsync(() => {
    const { service, reply, authChange } = setup();
    flushMicrotasks();
    reply.calls.reset();
    authChange('SIGNED_IN', { ...SESSION, user: { ...SESSION.user, id: 'member-2' } });
    void service.refresh();
    tick();
    expect(reply).toHaveBeenCalledTimes(1);
  }));

  it('ignores an account answer arriving after sign-out', fakeAsync(() => {
    const { service, reply } = setup();
    let answer: (value: ReturnType<typeof account>) => void = () => undefined;
    reply.and.returnValue(new Promise((resolve) => { answer = resolve; }));
    flushMicrotasks();
    void service.signOut();
    flushMicrotasks();
    answer(account());
    flushMicrotasks();
    expect(service.state()).toEqual({ status: 'signedOut' });
  }));

  it('keeps the old state during refresh and uses the last refresh when requests overlap', fakeAsync(() => {
    const { service, reply } = setup();
    flushMicrotasks();
    let answer: (value: ReturnType<typeof account>) => void = () => undefined;
    reply.and.returnValues(new Promise((resolve) => { answer = resolve; }), Promise.resolve(account({ ...MEMBER, pseudonym: 'NewName' })));
    void service.refresh();
    flushMicrotasks();
    expect(service.state().pseudonym).toBe('PlayerOne');
    void service.refresh();
    flushMicrotasks();
    answer(account({ ...MEMBER, pseudonym: 'OldName' }));
    flushMicrotasks();
    expect(service.state().pseudonym).toBe('NewName');
  }));
});
