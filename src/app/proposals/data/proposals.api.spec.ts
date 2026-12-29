import { TestBed } from '@angular/core/testing';

import { SupabaseService } from '@core/supabase.service';
import { ProposalError, ProposalsApi } from './proposals.api';

describe('ProposalsApi', () => {
  const match = { qid: 'Q123', name: 'Fixture game', mainGenre: 'other' as const, extraGenres: [], platforms: [], status: null };
  let api: ProposalsApi;
  let rpc: jasmine.Spy;
  let invoke: jasmine.Spy;
  let controller: AbortController;

  beforeEach(() => {
    rpc = jasmine.createSpy('rpc');
    invoke = jasmine.createSpy('invoke');
    controller = new AbortController();
    TestBed.configureTestingModule({
      providers: [{ provide: SupabaseService, useValue: { getClient: async () => ({ functions: { invoke }, rpc }) } }],
    });
    api = TestBed.inject(ProposalsApi);
  });

  it('returns game matches and passes through cancellation', async () => {
    invoke.and.resolveTo({ data: { games: [match] }, error: null });
    expect(await api.search('Fixture', controller.signal)).toEqual([match]);
    expect(invoke).toHaveBeenCalledWith('game-proposals', {
      body: { action: 'search', query: 'Fixture' }, signal: jasmine.any(AbortSignal),
    });
    const signal = invoke.calls.mostRecent().args[1].signal;
    controller.abort();
    expect(signal.aborted).toBeTrue();
  });

  it('sends only the selected QID and returns a submitted proposal', async () => {
    const data = { qid: 'Q123', status: 'proposed' as const, submitted: true };
    invoke.and.resolveTo({ data, error: null });
    expect(await api.submit('Q123', controller.signal)).toEqual(data);
    expect(invoke.calls.mostRecent().args[1].body).toEqual({ action: 'submit', qid: 'Q123' });
  });

  it('returns the duplicate state from a conflict response', async () => {
    const data = { qid: 'Q123', status: 'rejected' as const, submitted: false };
    invoke.and.resolveTo({ error: { context: Response.json(data, { status: 409 }) } });
    expect(await api.submit('Q123', controller.signal)).toEqual(data);
  });

  it('distinguishes service errors and unavailable entries', async () => {
    invoke.and.resolveTo({ error: { context: new Response(null, { status: 503 }) } });
    await expectAsync(api.search('Fixture', controller.signal)).toBeRejectedWithError(ProposalError, 'unavailable');
    invoke.and.resolveTo({ error: { context: new Response(null, { status: 422 }) } });
    await expectAsync(api.submit('Q123', controller.signal)).toBeRejectedWithError(ProposalError, 'unsupported');
  });
  it('maps the RPC history and uses its caller cancellation signal', async () => {
    const retry = jasmine.createSpy('retry').and.resolveTo({
      data: [{ game_id: '1', name: 'Fixture', slug: 'fixture', status: 'rejected', rejection_reason: 'Out of scope' }],
      status: 200,
      error: null,
    });
    const abortSignal = jasmine.createSpy('abortSignal').and.returnValue({ retry });
    rpc.and.returnValue({ abortSignal });
    expect(await api.history(controller.signal)).toEqual([
      { id: '1', name: 'Fixture', slug: 'fixture', status: 'rejected', rejectionReason: 'Out of scope' },
    ]);
    expect(rpc).toHaveBeenCalledOnceWith('my_game_proposals');
    expect(abortSignal).toHaveBeenCalledOnceWith(jasmine.any(AbortSignal));
    expect(retry).toHaveBeenCalledOnceWith(false);
  });

});
