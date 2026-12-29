import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  output,
  resource,
  signal,
  untracked,
} from '@angular/core';
import { form, FormField, FormRoot, required, validate } from '@angular/forms/signals';

import { SessionService } from '@core/session.service';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { DialogComponent } from '@shared/ui/dialog/dialog.component';
import { InputFieldComponent } from '@shared/ui/input-field/input-field.component';
import { NoticeComponent } from '@shared/ui/notice/notice.component';
import { SelectFieldComponent } from '@shared/ui/select-field/select-field.component';
import { TextAreaComponent } from '@shared/ui/text-area/text-area.component';
import { AddResult, LinksApi, NOT_ANSWERED, problemOf, RefusedChange } from '../../data/links.api';
import { YoutubeApi } from '../../data/youtube.api';
import { addressProblem } from '../../model/address';
import { LINK_LANGUAGES, LINK_TYPES, LinkLanguage, LinkType, OwnLink } from '../../model/link';
import { MAX_TAG_LENGTH, MAX_TAGS, parseTags, suggestTags, takeTag } from '../../model/tags';
import { youtubeAddress } from '../../model/youtube';

/** Why the last try did not add the link: what the database said about the address. */
type Refusal = Exclude<AddResult, { outcome: 'added' }> | { outcome: 'invalid' };

const EMPTY = { url: '', title: '', type: '', language: '', tags: '', description: '' };
const NO_TITLE = 'Enter a title.';
/** For a link that the admin has removed, or that is deleted, while it was edited. */
const LINK_GONE = "This link has been removed or deleted, so it can't be changed.";
let lastId = 0;
/** The line below the title, for each step of asking YouTube. */
const TITLE_LINES = {
  none: '',
  running: 'Getting the title from YouTube…',
  filled: 'Title filled in from YouTube. You can change it.',
  failed: "YouTube didn't give a title. Type one yourself.",
};

/** What the form starts with: nothing, or the saved values. The address of a saved link is no field. */
const valuesOf = (link: OwnLink | null): typeof EMPTY =>
  link
    ? {
        url: '',
        title: link.title,
        type: link.type,
        language: link.language,
        tags: link.tags.join(', '),
        description: link.description,
      }
    : EMPTY;

const asError = (message: string | null) => (message ? { kind: 'rule', message } : undefined);

function tagsProblem(text: string): string | null {
  const tags = parseTags(text);
  if (tags.length > MAX_TAGS) return `Use at most ${MAX_TAGS} tags.`;
  // Characters as the database counts them.
  return tags.some((tag) => [...tag].length > MAX_TAG_LENGTH)
    ? `Each tag can have at most ${MAX_TAG_LENGTH} characters.`
    : null;
}

/**
 * The form for a link. Without one it adds a link to a game, and what was typed stays until the link
 * is added. With one it changes that link, and closing discards what was typed.
 */
@Component({
  selector: 'app-link-form-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    DialogComponent,
    FormField,
    FormRoot,
    InputFieldComponent,
    NoticeComponent,
    SelectFieldComponent,
    TextAreaComponent,
  ],
  templateUrl: './link-form-dialog.component.html',
  styleUrl: './link-form-dialog.component.scss',
})
export class LinkFormDialogComponent {
  private readonly api = inject(LinksApi);
  private readonly session = inject(SessionService);
  private readonly youtube = inject(YoutubeApi);

  /** Set: the form edits this link. */
  readonly link = input<OwnLink | null>(null);
  /** For adding only. */
  readonly slug = input('');
  readonly gameName = input('');
  readonly open = model(false);
  /** The database has added the link, also if the dialog was closed meanwhile. */
  readonly added = output<{ id: string }>();
  /** The database has saved the changes, also if the dialog was closed meanwhile. */
  readonly saved = output<void>();
  /** Why changes were not saved. A lost right is reported by `rightGone`. */
  readonly refused = output<RefusedChange>();
  readonly closed = output<void>();
  /** The id of the listed or removed link to show, after the dialog has closed. */
  readonly shown = output<string>();
  /** The member may no longer add or change links. Reported after the dialog has closed. */
  readonly rightGone = output<void>();

  protected readonly types = LINK_TYPES;
  protected readonly languages = LINK_LANGUAGES;

  // Both start over with the next edited link.
  protected readonly pending = linkedSignal(() => (this.link(), false));
  /** A failure of the whole form. Not a form error: that would block the next try. */
  protected readonly problem = linkedSignal(() => (this.link(), ''));
  /** The form holds this very object until something is typed. */
  private readonly savedValues = computed(() => valuesOf(this.link()));
  private readonly data = linkedSignal(() => this.savedValues());
  private readonly address = computed(() => this.data().url);
  /** Says something about one address only, so another one empties it. */
  private readonly refusal = linkedSignal({ source: this.address, computation: (): Refusal | null => null });
  /** The link the database named with its refusal. */
  protected readonly refusedId = computed(() => {
    const refusal = this.refusal();
    return refusal && 'id' in refusal ? refusal.id : null;
  });
  protected readonly addressError = computed(() => {
    const refusal = this.refusal();
    switch (refusal?.outcome) {
      case 'listed':
        return `This address is already listed for this game as "${refusal.title}".`;
      case 'removed':
        return 'The admin removed this address from this game. Only the admin can restore it.';
      case 'invalid':
        return "This address can't be used. Check it and try again.";
      default:
        return '';
    }
  });

  protected readonly counter = computed(
    () => `${this.data().description.length} of 500 characters. Plain text only.`,
  );

  protected readonly linkForm = form(
    this.data,
    (path) => {
      // The address of a saved link stays, so there is nothing to check.
      required(path.url, { message: 'Enter the address of the link.', when: () => !this.link() });
      validate(path.url, ({ value }) => asError(this.link() ? null : addressProblem(value())));
      required(path.title, { message: NO_TITLE });
      validate(path.title, ({ value }) => asError(value() && !value().trim() ? NO_TITLE : null));
      required(path.type, { message: 'Choose a type.' });
      required(path.language, { message: 'Choose a language.' });
      validate(path.tags, ({ value }) => asError(tagsProblem(value())));
    },
    {
      submission: {
        // Not waited for: the form would stay "submitting" after the dialog was closed.
        action: async () => {
          const link = this.link();
          void (link ? this.save(link) : this.add());
        },
        onInvalid: (tree) => tree().errorSummary()[0]?.fieldTree().focusBoundControl(),
      },
    },
  );

  protected readonly tagsLabelId = `app-link-form-tags-${++lastId}`;
  /** Read when the dialog opens, not with the page. */
  private readonly tagsInUse = resource({
    params: () => this.open() || undefined,
    loader: ({ abortSignal }) => this.api.linkTags(abortSignal),
  });
  private readonly tags = computed(() => this.data().tags);
  // A help only: without the tags in use there is nothing to suggest, and nothing to say about it.
  protected readonly suggestions = computed(() =>
    this.tagsInUse.hasValue() ? suggestTags(this.tags(), this.tagsInUse.value()) : [],
  );
  /** For the screen reader. Empty again with the next change of the field. */
  protected readonly tagAdded = linkedSignal({ source: this.tags, computation: () => '' });

  private readonly titleState = signal<keyof typeof TITLE_LINES>('none');
  protected readonly titleLine = computed(() => TITLE_LINES[this.titleState()]);
  /** The title that came from YouTube. As long as the field holds it, it may be replaced. */
  private readonly fetchedTitle = signal('');
  /** The plain address the title was last asked for, while the address field still means it. */
  private askedFor: string | null = null;
  private titleRequest?: AbortController;

  constructor() {
    effect((onCleanup) => {
      // Every change of the address starts the wait anew.
      const plain = youtubeAddress(this.address());
      const open = this.open();
      if (plain !== this.askedFor) untracked(() => this.forgetTitle());
      if (!open || !plain || plain === this.askedFor) return;
      const wait = setTimeout(() => void this.fetchTitle(plain), 500);
      onCleanup(() => clearTimeout(wait));
    });
  }

  /** What to report once the dialog has closed: until then the page behind it takes no focus. */
  private readonly leaving = signal<(() => void) | null>(null);

  protected close(): void {
    this.open.set(false);
    this.closed.emit();
    const report = this.leaving();
    this.leaving.set(null);
    report?.();
  }

  protected show(id: string): void {
    this.leave(() => this.shown.emit(id));
  }

  private leave(report: () => void): void {
    // Closed already, for example with "Close form" while the answer was on its way.
    if (!this.open()) return report();
    this.leaving.set(report);
    this.open.set(false);
  }

  protected take(tag: string): void {
    this.data.update((data) => ({ ...data, tags: takeTag(data.tags, tag) }));
    this.tagAdded.set(`Tag ${tag} added.`);
    this.linkForm.tags().focusBoundControl();
  }

  private async fetchTitle(plain: string): Promise<void> {
    const request = new AbortController();
    this.titleRequest = request;
    this.askedFor = plain;
    this.titleState.set('running');
    const title = await this.youtube.title(plain, request.signal);
    // Meanwhile the address means something else, or the form was emptied.
    if (request.signal.aborted || youtubeAddress(this.address()) !== plain) return;
    const typed = this.data().title;
    // What the member typed stays, and there is nothing to say about it.
    if (typed && typed !== this.fetchedTitle()) return this.titleState.set('none');
    if (title === null) return this.titleState.set('failed');
    this.fetchedTitle.set(title);
    this.data.update((data) => ({ ...data, title }));
    this.titleState.set('filled');
  }

  /** The address changed: no answer is awaited, and a fetched title that was not edited goes. */
  private forgetTitle(): void {
    this.titleRequest?.abort();
    this.askedFor = null;
    this.titleState.set('none');
    const fetched = this.fetchedTitle();
    if (fetched && this.data().title === fetched) this.data.update((data) => ({ ...data, title: '' }));
    this.fetchedTitle.set('');
  }

  private async add(): Promise<void> {
    if (this.pending()) return;
    this.pending.set(true);
    this.problem.set('');
    this.refusal.set(null);
    const sent = this.data();
    const { url, title, type, language, tags, description } = sent;
    try {
      const result = await this.api.addLink({
        slug: this.slug(),
        // As addressProblem() checked it: the trim of the database leaves a byte order mark in place.
        url: url.trim(),
        title,
        type: type as LinkType,
        language: language as LinkLanguage,
        tags: parseTags(tags),
        description: description.trim(),
      });
      if (result.outcome === 'added') {
        // Every change makes a new object. What was typed meanwhile stays, and so does the dialog.
        const unchanged = this.data() === sent;
        if (unchanged) this.linkForm().reset(EMPTY);
        // Before the dialog closes: the page behind it takes no focus until then.
        this.added.emit({ id: result.id });
        if (unchanged) this.open.set(false);
      } else {
        this.refuse(url, result);
      }
    } catch (error) {
      const problem = problemOf(error);
      if (problem === 'invalidAddress') this.refuse(url, { outcome: 'invalid' });
      else if (problem === 'notAllowed') await this.checkRight(null);
      else if (problem === 'rateLimited') {
        this.problem.set('You can add up to 10 links per hour. Please try again later.');
      } else this.problem.set(NOT_ANSWERED);
    }
    this.pending.set(false);
  }

  private async save(link: OwnLink): Promise<void> {
    if (this.pending()) return;
    this.pending.set(true);
    this.problem.set('');
    const sent = this.data();
    const { title, type, language, tags, description } = sent;
    try {
      await this.api.updateLink({
        id: link.id,
        title,
        type: type as LinkType,
        language: language as LinkLanguage,
        tags: parseTags(tags),
        description: description.trim(),
      });
      this.saved.emit();
      // An answer that comes late must not close the form of another link, nor lose what was typed since.
      // Opened again and untouched, the form holds the values from before the change, so it closes too.
      const untouched = this.data() === sent || this.data() === this.savedValues();
      if (this.link() === link && untouched) this.open.set(false);
    } catch (error) {
      const problem = problemOf(error);
      if (problem === 'notAllowed') await this.checkRight(link);
      else {
        this.refused.emit({ id: link.id, problem });
        if (this.link() === link) {
          this.problem.set(problem === 'linkRemoved' || problem === 'noSuchLink' ? LINK_GONE : NOT_ANSWERED);
        }
      }
    }
    if (this.link() === link) this.pending.set(false);
  }

  /** The database refused the right to add or change, of which the session may not know yet. */
  private async checkRight(link: OwnLink | null): Promise<void> {
    await this.session.refresh();
    const { status } = this.session.state();
    if (status !== 'member' && status !== 'admin') this.leave(() => this.rightGone.emit());
    else if (this.link() === link) this.problem.set(NOT_ANSWERED);
  }

  private refuse(sent: string, refusal: Refusal): void {
    // The address was changed while the answer was on its way.
    if (this.address() !== sent) return;
    this.refusal.set(refusal);
    this.linkForm.url().focusBoundControl();
  }
}
