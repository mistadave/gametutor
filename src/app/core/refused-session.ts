import { forgetStoredSession, readStoredSession } from './session.service';

/** Runs the query again without the stored session when the server refuses it (status 401). */
export async function retryAsVisitor<T extends { status: number }>(
  query: () => PromiseLike<T>,
  signal: AbortSignal,
): Promise<T> {
  const storedSession = readStoredSession();
  const result = await query();
  if (result.status !== 401 || storedSession === null) return result;
  // A refused stored session must not hide from a visitor what everybody may read.
  forgetStoredSession(storedSession);
  signal.throwIfAborted();
  return query();
}
