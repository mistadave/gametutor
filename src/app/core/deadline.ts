/** Rejects after 10 seconds, for calls that take no abort signal. The call itself goes on. */
export function withDeadline<T>(work: PromiseLike<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    // The same error name as AbortSignal.timeout(), which the other calls use.
    const timer = setTimeout(() => reject(new DOMException('No answer in time', 'TimeoutError')), 10_000);
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}
