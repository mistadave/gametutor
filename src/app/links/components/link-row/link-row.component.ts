import { ChangeDetectionStrategy, Component, ElementRef, computed, input, viewChild } from '@angular/core';

import { LINK_LANGUAGES, LINK_TYPES, TutorialLink } from '../../model/link';

/** One tutorial link: the title opens the page, the rest says what it is. */
@Component({
  selector: 'app-link-row',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h3 #title tabindex="-1">
      <a [href]="link().url" target="_blank" rel="noopener noreferrer">{{ link().title }}<span class="visually-hidden"> (opens in new tab)</span></a>
    </h3>
    <p>{{ typeLabel() }} · {{ languageLabel() }}</p>
    <p>Added by {{ link().pseudonym ?? 'former member' }}</p>
  `,
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
        gap: var(--space-sm);
        padding: var(--space-md);
        background: var(--color-surface);
        border: var(--border-width) solid var(--color-border);
        border-radius: var(--radius);
        overflow-wrap: anywhere;
      }

      h3,
      p {
        margin: 0;
      }
    `,
  ],
})
export class LinkRowComponent {
  readonly link = input.required<TutorialLink>();

  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');

  protected readonly typeLabel = computed(
    () => LINK_TYPES.find((entry) => entry.value === this.link().type)?.label ?? this.link().type,
  );
  protected readonly languageLabel = computed(
    () => LINK_LANGUAGES.find((entry) => entry.value === this.link().language)?.label ?? this.link().language,
  );

  /** For when the row is replaced: the title stays in every state. */
  focusTitle(): void {
    this.title().nativeElement.focus();
  }
}
