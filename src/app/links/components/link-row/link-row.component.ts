import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { ButtonComponent } from '@shared/ui/button/button.component';
import { IconComponent } from '@shared/ui/icon/icon.component';
import { NoticeComponent } from '@shared/ui/notice/notice.component';
import { TagComponent } from '@shared/ui/tag/tag.component';
import { dayOf, domainOf, LINK_LANGUAGES, LINK_TYPES, TutorialLink } from '../../model/link';

/**
 * One tutorial link: the title opens the material, the rest says what it is. What a page puts into the
 * row stands below the byline.
 */
@Component({
  selector: 'app-link-row',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, IconComponent, NgTemplateOutlet, NoticeComponent, RouterLink, TagComponent],
  templateUrl: './link-row.component.html',
  styleUrl: './link-row.component.scss',
})
export class LinkRowComponent {
  readonly link = input.required<TutorialLink>();
  readonly headingLevel = input<2 | 3>(3);
  /** Set for an own link, shown away from the page of its game. */
  readonly game = input<{ slug: string; name: string } | null>(null);

  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');
  private readonly description = viewChild<ElementRef<HTMLElement>>('description');

  // Every value of the database has its entry, which the spec of the model checks.
  protected readonly type = computed(() => LINK_TYPES.find((entry) => entry.value === this.link().type)!);
  protected readonly language = computed(
    () => LINK_LANGUAGES.find((entry) => entry.value === this.link().language)!.label,
  );
  /** The language of the member's own words, if it is one of the four. */
  protected readonly lang = computed(() => (this.link().language === 'other' ? null : this.link().language));
  protected readonly domain = computed(() => domainOf(this.link().url));
  protected readonly day = computed(() => dayOf(this.link().createdAt));
  protected readonly removedDay = computed(() => {
    const { removedAt } = this.link();
    return removedAt && dayOf(removedAt);
  });
  protected readonly upvotes = computed(() => {
    const { upvotes } = this.link();
    return upvotes === 1 ? '1 upvote' : `${upvotes} upvotes`;
  });

  protected readonly expanded = signal(false);
  /** Whether the closed description hides text. */
  protected readonly cut = signal(false);

  constructor() {
    // Only closed text can be measured. Another width or font changes what fits into its lines.
    afterRenderEffect((onCleanup) => {
      const element = this.description()?.nativeElement;
      // Another text may be cut as well, although the closed box keeps its size.
      this.link();
      if (!element || this.expanded()) return;
      const measure = () => this.cut.set(element.scrollHeight > element.clientHeight);
      const observer = new ResizeObserver(measure);
      observer.observe(element);
      void document.fonts.ready.then(measure);
      onCleanup(() => observer.disconnect());
    });
  }

  /** For when the row is replaced: the title stays in every state. */
  focusTitle(): void {
    this.title().nativeElement.focus();
  }
}
