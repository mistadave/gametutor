// Stands in for LinksApi in component tests. Import this from spec files of the links only.
import { OwnLink, ReportReason, TutorialLink } from '../model/link';
import { AddResult, LinkChange, LinksError, LinksProblem, NewLink } from './links.api';

/** A visible link; `part` overrides what a test is about. */
export function link(id: string, part: Partial<TutorialLink> = {}): TutorialLink {
  return {
    id,
    url: `https://example.com/${id}`,
    title: `Link ${id}`,
    type: 'video',
    language: 'de',
    tags: [],
    description: '',
    pseudonym: 'Kim',
    createdAt: new Date(2026, 0, 1),
    upvotes: 0,
    removedAt: null,
    removalReason: null,
    ...part,
  };
}

/** A visible link of the reader, in the game "Elden Ring". */
export function ownLink(id: string, part: Partial<OwnLink> = {}): OwnLink {
  return { ...link(id), game: { slug: 'elden-ring', name: 'Elden Ring' }, ...part };
}

export class FakeLinksApi {
  /** The slug of every read, in order. */
  readonly reads: string[] = [];
  /** Every link sent to addLink, in order. */
  readonly sent: NewLink[] = [];
  private links: () => Promise<TutorialLink[]> = () => Promise.resolve([]);
  private addition: () => Promise<AddResult> = () => Promise.resolve({ outcome: 'added', id: 'new' });

  answerLinks(links: TutorialLink[]): void {
    this.links = () => Promise.resolve(links);
  }

  failLinks(problem: LinksProblem = 'unreachable'): void {
    this.links = () => Promise.reject(new LinksError(problem));
  }

  /** The next reads stay without an answer. */
  holdLinks(): void {
    this.links = () => new Promise<never>(() => undefined);
  }

  gameLinks(slug: string): Promise<TutorialLink[]> {
    this.reads.push(slug);
    return this.links();
  }

  setLinkVote(_id: string, voted: boolean): Promise<{ upvotes: number; voted: boolean }> {
    return Promise.resolve({ upvotes: voted ? 1 : 0, voted });
  }

  /** How often the own links were asked for. */
  ownReads = 0;
  private own: () => Promise<OwnLink[]> = () => Promise.resolve([]);

  answerOwn(links: OwnLink[]): void {
    this.own = () => Promise.resolve(links);
  }

  failOwn(problem: LinksProblem = 'unreachable'): void {
    this.own = () => Promise.reject(new LinksError(problem));
  }

  /** The next reads stay without an answer. */
  holdOwn(): void {
    this.own = () => new Promise<never>(() => undefined);
  }

  myLinks(): Promise<OwnLink[]> {
    this.ownReads++;
    return this.own();
  }

  /** The signal of every read of the counts, in order. */
  readonly countReads: AbortSignal[] = [];
  private counts: () => Promise<ReadonlyMap<string, number>> = () => Promise.resolve(new Map());

  answerCounts(counts: Record<string, number>): void {
    this.counts = () => Promise.resolve(new Map(Object.entries(counts)));
  }

  failCounts(problem: LinksProblem = 'unreachable'): void {
    this.counts = () => Promise.reject(new LinksError(problem));
  }

  /** The next reads wait. Each call adds its own entry to the returned list, to answer or fail it. */
  holdCounts(): { answer: (counts: Record<string, number>) => void; fail: (problem?: LinksProblem) => void }[] {
    const held: { answer: (counts: Record<string, number>) => void; fail: (problem?: LinksProblem) => void }[] = [];
    this.counts = () =>
      new Promise((resolve, reject) =>
        held.push({
          answer: (counts) => resolve(new Map(Object.entries(counts))),
          fail: (problem = 'unreachable') => reject(new LinksError(problem)),
        }),
      );
    return held;
  }

  linkCounts(abortSignal: AbortSignal): Promise<ReadonlyMap<string, number>> {
    this.countReads.push(abortSignal);
    return this.counts();
  }

  /** How often the tags in use were asked for. */
  tagReads = 0;
  private tags: () => Promise<string[]> = () => Promise.resolve([]);

  answerTags(tags: string[]): void {
    this.tags = () => Promise.resolve(tags);
  }

  failTags(problem: LinksProblem = 'unreachable'): void {
    this.tags = () => Promise.reject(new LinksError(problem));
  }

  /** The next reads of the tags wait until the test answers them. */
  holdTags(): (tags: string[]) => void {
    let answer!: (tags: string[]) => void;
    const held = new Promise<string[]>((resolve) => (answer = resolve));
    this.tags = () => held;
    return answer;
  }

  linkTags(): Promise<string[]> {
    this.tagReads++;
    return this.tags();
  }

  answerAdd(result: AddResult): void {
    this.addition = () => Promise.resolve(result);
  }

  failAdd(problem: LinksProblem): void {
    this.addition = () => Promise.reject(new LinksError(problem));
  }

  /** The next additions wait until the test answers or fails them. */
  holdAdd(): { answer: (result: AddResult) => void; fail: (problem: LinksProblem) => void } {
    let answer!: (result: AddResult) => void;
    let reject!: (error: LinksError) => void;
    const held = new Promise<AddResult>((resolve, refuse) => {
      answer = resolve;
      reject = refuse;
    });
    this.addition = () => held;
    return { answer, fail: (problem) => reject(new LinksError(problem)) };
  }

  addLink(link: NewLink): Promise<AddResult> {
    this.sent.push(link);
    return this.addition();
  }

  /** Every change sent to updateLink, in order. */
  readonly changes: LinkChange[] = [];
  private change: () => Promise<void> = () => Promise.resolve();

  failChange(problem: LinksProblem): void {
    this.change = () => Promise.reject(new LinksError(problem));
  }

  answerChange(): void {
    this.change = () => Promise.resolve();
  }

  /** The next changes wait until the test answers or fails them. */
  holdChange(): { answer: () => void; fail: (problem: LinksProblem) => void } {
    let answer!: () => void;
    let reject!: (error: LinksError) => void;
    const held = new Promise<void>((resolve, refuse) => {
      answer = resolve;
      reject = refuse;
    });
    this.change = () => held;
    return { answer, fail: (problem) => reject(new LinksError(problem)) };
  }

  updateLink(link: LinkChange): Promise<void> {
    this.changes.push(link);
    return this.change();
  }

  /** The id of every link sent to deleteLink, in order. */
  readonly deletions: string[] = [];
  private deletion: () => Promise<void> = () => Promise.resolve();

  failDelete(problem: LinksProblem): void {
    this.deletion = () => Promise.reject(new LinksError(problem));
  }

  answerDelete(): void {
    this.deletion = () => Promise.resolve();
  }

  /** The next deletions wait until the test answers or fails them. */
  holdDelete(): { answer: () => void; fail: (problem: LinksProblem) => void } {
    let answer!: () => void;
    let reject!: (error: LinksError) => void;
    const held = new Promise<void>((resolve, refuse) => {
      answer = resolve;
      reject = refuse;
    });
    this.deletion = () => held;
    return { answer, fail: (problem) => reject(new LinksError(problem)) };
  }

  deleteLink(id: string): Promise<void> {
    this.deletions.push(id);
    return this.deletion();
  }

  /** Every report sent to reportLink, in order: id, reason and note. */
  readonly reports: [string, ReportReason, string][] = [];
  private report: () => Promise<void> = () => Promise.resolve();

  /** The next reports wait until the test answers or fails them. */
  holdReport(): { answer: () => void; fail: (problem: LinksProblem) => void } {
    let answer!: () => void;
    let reject!: (error: LinksError) => void;
    const held = new Promise<void>((resolve, refuse) => {
      answer = resolve;
      reject = refuse;
    });
    this.report = () => held;
    return { answer, fail: (problem) => reject(new LinksError(problem)) };
  }

  reportLink(linkId: string, reason: ReportReason, note: string): Promise<void> {
    this.reports.push([linkId, reason, note]);
    return this.report();
  }

  /** Every removal sent to removeLink, in order: id and reason. */
  readonly removals: [string, string][] = [];
  private removal: () => Promise<void> = () => Promise.resolve();

  answerRemove(): void {
    this.removal = () => Promise.resolve();
  }

  /** The next removals wait until the test answers or fails them. */
  holdRemove(): { answer: () => void; fail: (problem: LinksProblem) => void } {
    let answer!: () => void;
    let reject!: (error: LinksError) => void;
    const held = new Promise<void>((resolve, refuse) => {
      answer = resolve;
      reject = refuse;
    });
    this.removal = () => held;
    return { answer, fail: (problem) => reject(new LinksError(problem)) };
  }

  removeLink(id: string, reason: string): Promise<void> {
    this.removals.push([id, reason]);
    return this.removal();
  }

  /** The id of every link sent to restoreLink, in order. */
  readonly restorations: string[] = [];
  private restoration: () => Promise<void> = () => Promise.resolve();

  answerRestore(): void {
    this.restoration = () => Promise.resolve();
  }

  /** The next restorations wait. Each call adds its own entry to the returned list, to answer or fail it. */
  holdRestore(): { answer: () => void; fail: (problem: LinksProblem) => void }[] {
    const held: { answer: () => void; fail: (problem: LinksProblem) => void }[] = [];
    this.restoration = () =>
      new Promise<void>((resolve, reject) =>
        held.push({ answer: resolve, fail: (problem) => reject(new LinksError(problem)) }),
      );
    return held;
  }

  restoreLink(id: string): Promise<void> {
    this.restorations.push(id);
    return this.restoration();
  }
}
