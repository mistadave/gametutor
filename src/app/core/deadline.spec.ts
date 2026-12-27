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

  it('hands on the error of the call', async () => {
    const error = new Error('refused');

    await expectAsync(withDeadline(Promise.reject(error))).toBeRejectedWith(error);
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

  for (const late of ['answer', 'failure']) {
    it(`is not changed by a later ${late}`, async () => {
      let resolve!: (value: string) => void;
      let reject!: (error: Error) => void;
      const work = new Promise<string>((yes, no) => {
        resolve = yes;
        reject = no;
      });
      const seen = watch(withDeadline(work));
      jasmine.clock().tick(10_000);
      await settle();

      late === 'answer' ? resolve('too late') : reject(new Error('too late'));
      // A real turn of the event loop, so that an unhandled rejection would fail this spec.
      jasmine.clock().uninstall();
      await new Promise((done) => setTimeout(done));
      jasmine.clock().install();

      expect(seen.state).toBe('TimeoutError');
    });
  }
});
