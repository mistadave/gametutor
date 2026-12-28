import { TestBed } from '@angular/core/testing';

import { LinkCounts } from './link-counts';
import { LinksApi } from './links.api';
import { FakeLinksApi } from './links.testing';

describe('LinkCounts', () => {
  let api: FakeLinksApi;

  beforeEach(() => {
    api = new FakeLinksApi();
    TestBed.configureTestingModule({ providers: [{ provide: LinksApi, useValue: api }] });
  });

  /** Starts the reads and lets the answers arrive. No whenStable: a held read never ends. */
  async function settle() {
    TestBed.tick();
    await new Promise((done) => setTimeout(done));
    TestBed.tick();
  }

  it('knows nothing before the answer, then the number of each game, and 0 for a game without a row', async () => {
    const held = api.holdCounts();
    const counts = TestBed.inject(LinkCounts);
    await settle();
    expect(counts.of('celeste')).toBeUndefined();

    held[0].answer({ doom: 3, celeste: 1 });
    await settle();

    expect([counts.of('celeste'), counts.of('doom'), counts.of('mystery-game')]).toEqual([1, 3, 0]);
  });

  it('asks once when it is refreshed as soon as it exists', async () => {
    TestBed.inject(LinkCounts).refresh();
    await settle();

    expect(api.countReads.length).toBe(1);
  });

  it('knows nothing after a failure without earlier numbers, names the problem and tries again', async () => {
    const log = spyOn(console, 'error');
    api.failCounts();
    const counts = TestBed.inject(LinkCounts);
    await settle();

    expect(counts.of('celeste')).toBeUndefined();
    expect(log).toHaveBeenCalledOnceWith(jasmine.objectContaining({ name: 'LinksError', problem: 'unreachable' }));

    api.answerCounts({ celeste: 2 });
    counts.refresh();
    await settle();

    expect(counts.of('celeste')).toBe(2);
    expect(api.countReads.length).toBe(2);
  });

  // Nothing reads the number before the refresh: the answer is kept although nobody looked at it.
  it('keeps the old number during a refresh and after a failed one', async () => {
    spyOn(console, 'error');
    api.answerCounts({ celeste: 1 });
    const counts = TestBed.inject(LinkCounts);
    await settle();
    const held = api.holdCounts();

    counts.refresh();
    await settle();
    expect(counts.of('celeste')).toBe(1);
    expect(counts.of('doom')).toBe(0);

    held[0].fail();
    await settle();
    expect(counts.of('celeste')).toBe(1);
  });

  it('reads again although a read is still running, and drops the older one', async () => {
    const held = api.holdCounts();
    const counts = TestBed.inject(LinkCounts);
    await settle();

    counts.refresh();
    await settle();

    expect(api.countReads.length).toBe(2);
    expect(api.countReads[0].aborted).toBeTrue();
    held[1].answer({ celeste: 2 });
    held[0].answer({ celeste: 1 });
    await settle();
    expect(counts.of('celeste')).toBe(2);
  });
});
