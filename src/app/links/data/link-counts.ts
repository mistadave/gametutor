import { effect, inject, Injectable, linkedSignal, resource, signal } from '@angular/core';

import { LinksApi } from './links.api';

type Counts = ReadonlyMap<string, number>;

/** The number of links of every game, apart from the games, so that nothing waits for it. */
@Injectable({ providedIn: 'root' })
export class LinkCounts {
  private readonly api = inject(LinksApi);
  /** Each new value starts a read and drops one still running; `reload()` would be lost during it. */
  private readonly round = signal(0);
  private readonly read = resource({
    params: () => this.round(),
    loader: ({ abortSignal }) => this.api.linkCounts(abortSignal),
  });
  /** The last answer: the resource has no value while it reads again and after a failure. */
  private readonly known = linkedSignal<Counts | undefined, Counts | undefined>({
    source: () => (this.read.hasValue() ? this.read.value() : undefined),
    computation: (answer, previous) => answer ?? previous?.value,
  });

  constructor() {
    effect(() => {
      const error = this.read.error();
      if (error) {
        console.error(error);
      }
    });
  }

  /** The number of visible links of this game; undefined while it is not known. */
  of(slug: string): number | undefined {
    const counts = this.known();
    return counts && (counts.get(slug) ?? 0);
  }

  /** Reads the counts again; the old ones stay until the answer is there. */
  refresh(): void {
    // A linked signal is computed only when read: take the answer before it goes away.
    this.known();
    this.round.update((round) => round + 1);
  }
}
