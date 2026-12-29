import { withDeadline } from './deadline';

describe('withDeadline', () => {
  /** Lets the promise handlers run; the clock of Jasmine holds only the timers. */
  async function settle(): Promise<void> {
    for (let i = 0; i < 5; i++) {
      await Promise.resolve();
    }
  }

  function watch(promise: Promise<unknown>): { state: unknown } {
    const seen: { state: unknown } = { state: 'waiting' };
    promise.then(
      (value) => (seen.state = value),
      (error: Error) => (seen.state = error.name),
    );
    return seen;
  }

  beforeEach(() => jasmine.clock().install());
  afterEach(() => jasmine.clock().uninstall());

  it('hands on the result of the call', async () => {
    await expectAsync(withDeadline(Promise.resolve(42))).toBeResolvedTo(42);
  });

  it('gives up after 10 seconds without an answer', async () => {
    const seen = watch(withDeadline(new Promise(() => {})));

    jasmine.clock().tick(9_999);
    await settle();
    expect(seen.state).toBe('waiting');

    jasmine.clock().tick(1);
    await settle();
    expect(seen.state).toBe('TimeoutError');
  });
});
