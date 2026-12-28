import { retryAsVisitor } from './refused-session';
import { SESSION_STORAGE_KEY } from './supabase.service';

/** Answers with these statuses in turn, and notes which session each query found. */
function queries(...statuses: number[]) {
  const sessions: (string | null)[] = [];
  const query = () => {
    sessions.push(localStorage.getItem(SESSION_STORAGE_KEY));
    return Promise.resolve({ status: statuses[sessions.length - 1] });
  };
  return { query, sessions };
}

describe('retryAsVisitor', () => {
  const signal = new AbortController().signal;

  beforeEach(() => localStorage.setItem(SESSION_STORAGE_KEY, 'stored'));
  afterEach(() => localStorage.removeItem(SESSION_STORAGE_KEY));

  it('forgets a refused session, asks once more and returns that answer', async () => {
    const { query, sessions } = queries(401, 200);

    await expectAsync(retryAsVisitor(query, signal)).toBeResolvedTo({ status: 200 });
    expect(sessions).toEqual(['stored', null]);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('asks a visitor without a stored session only once', async () => {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    const { query, sessions } = queries(401, 200);

    await expectAsync(retryAsVisitor(query, signal)).toBeResolvedTo({ status: 401 });
    expect(sessions.length).toBe(1);
  });

  it('makes no third try when the visitor is refused too', async () => {
    const { query, sessions } = queries(401, 401, 200);

    await expectAsync(retryAsVisitor(query, signal)).toBeResolvedTo({ status: 401 });
    expect(sessions.length).toBe(2);
  });

  for (const status of [200, 403, 503]) {
    it(`asks once and keeps the session for status ${status}`, async () => {
      const { query, sessions } = queries(status, 200);

      await expectAsync(retryAsVisitor(query, signal)).toBeResolvedTo({ status });
      expect(sessions.length).toBe(1);
      expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBe('stored');
    });
  }

  it('sends no second query when the read was given up meanwhile', async () => {
    const controller = new AbortController();
    const { query, sessions } = queries(401, 200);
    const givenUp = () => {
      controller.abort();
      return query();
    };

    await expectAsync(retryAsVisitor(givenUp, controller.signal)).toBeRejectedWith(
      jasmine.objectContaining({ name: 'AbortError' }),
    );
    expect(sessions.length).toBe(1);
  });
});
