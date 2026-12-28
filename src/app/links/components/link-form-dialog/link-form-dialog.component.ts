import { ChangeDetectionStrategy, Component, computed, inject, input, model, output, signal } from '@angular/core';
import { form, FormField, FormRoot, required, validate } from '@angular/forms/signals';

import { ButtonComponent } from '@shared/ui/button/button.component';
import { DialogComponent } from '@shared/ui/dialog/dialog.component';
import { InputFieldComponent } from '@shared/ui/input-field/input-field.component';
import { NoticeComponent } from '@shared/ui/notice/notice.component';
import { SelectFieldComponent } from '@shared/ui/select-field/select-field.component';
import { TextAreaComponent } from '@shared/ui/text-area/text-area.component';
import { AddResult, LinksApi, NOT_ANSWERED, problemOf } from '../../data/links.api';
import { addressProblem, NOT_A_WEB_ADDRESS } from '../../model/address';
import { LINK_LANGUAGES, LINK_TYPES, LinkLanguage, LinkType } from '../../model/link';
import { MAX_TAG_LENGTH, MAX_TAGS, parseTags } from '../../model/tags';

/** Why the last try did not add the link: what the database said about the address. */
type Refusal = Exclude<AddResult, { outcome: 'added' }> | { outcome: 'invalid' };

const EMPTY = { url: '', title: '', type: '', language: '', tags: '', description: '' };
const NO_TITLE = 'Enter a title.';

const asError = (message: string | null) => (message ? { kind: 'rule', message } : undefined);

function tagsProblem(text: string): string | null {
  const tags = parseTags(text);
  if (tags.length > MAX_TAGS) return `Use at most ${MAX_TAGS} tags.`;
  // Characters as the database counts them.
  return tags.some((tag) => [...tag].length > MAX_TAG_LENGTH)
    ? `Each tag can have at most ${MAX_TAG_LENGTH} characters.`
    : null;
}

/** The form for adding a link to a game. What was typed stays until the link is added. */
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
})
export class LinkFormDialogComponent {
  private readonly api = inject(LinksApi);

  readonly slug = input.required<string>();
  readonly gameName = input.required<string>();
  readonly open = model(false);
  /** The database has added the link, also if the dialog was closed meanwhile. */
  readonly added = output<{ id: string }>();
  readonly closed = output<void>();
  readonly shown = output<string>();
  readonly rightGone = output<void>();

  protected readonly types = LINK_TYPES;
  protected readonly languages = LINK_LANGUAGES;

  protected readonly pending = signal(false);
  /** A failure of the whole form. Not a form error: that would block the next try. */
  protected readonly problem = signal('');
  private readonly refusal = signal<Refusal | null>(null);
  protected readonly addressError = computed(() => {
    const refusal = this.refusal();
    switch (refusal?.outcome) {
      case 'listed':
        return `This address is already listed for this game as "${refusal.title}".`;
      case 'removed':
        return 'The admin removed this address from this game. Only the admin can restore it.';
      case 'invalid':
        return NOT_A_WEB_ADDRESS;
      default:
        return '';
    }
  });

  private readonly data = signal(EMPTY);
  protected readonly counter = computed(
    () => `${this.data().description.length} of 500 characters. Plain text only.`,
  );

  protected readonly linkForm = form(
    this.data,
    (path) => {
      required(path.url, { message: 'Enter the address of the link.' });
      validate(path.url, ({ value }) => asError(addressProblem(value())));
      required(path.title, { message: NO_TITLE });
      validate(path.title, ({ value }) => asError(value() && !value().trim() ? NO_TITLE : null));
      required(path.type, { message: 'Choose a type.' });
      required(path.language, { message: 'Choose a language.' });
      validate(path.tags, ({ value }) => asError(tagsProblem(value())));
    },
    {
      submission: {
        // Not waited for: the form would stay "submitting" after the dialog was closed.
        action: async () => void this.add(),
        onInvalid: (tree) => tree().errorSummary()[0]?.fieldTree().focusBoundControl(),
      },
    },
  );

  protected close(): void {
    this.open.set(false);
    this.closed.emit();
  }

  private async add(): Promise<void> {
    if (this.pending()) return;
    this.pending.set(true);
    this.problem.set('');
    this.refusal.set(null);
    const { url, title, type, language, tags, description } = this.data();
    try {
      const result = await this.api.addLink({
        slug: this.slug(),
        url,
        title,
        type: type as LinkType,
        language: language as LinkLanguage,
        tags: parseTags(tags),
        description: description.trim(),
      });
      if (result.outcome === 'added') {
        this.linkForm().reset(EMPTY);
        // Before the dialog closes: the page behind it takes no focus until then.
        this.added.emit({ id: result.id });
        this.open.set(false);
      } else {
        this.refuse(result);
      }
    } catch (error) {
      if (problemOf(error) === 'invalidAddress') this.refuse({ outcome: 'invalid' });
      else this.problem.set(NOT_ANSWERED);
    }
    this.pending.set(false);
  }

  private refuse(refusal: Refusal): void {
    this.refusal.set(refusal);
    this.linkForm.url().focusBoundControl();
  }
}
