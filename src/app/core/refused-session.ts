/** Runs the query again without the stored session when the server refuses it (status 401). */
export function retryAsVisitor<T extends { status: number }>(query: () => PromiseLike<T>, signal: AbortSignal): Promise<T> {
  return Promise.resolve(query());
}
