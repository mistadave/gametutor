import { Location } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  resource,
  signal,
  viewChild,
  viewChildren,
  WritableSignal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { SessionService } from '@core/session.service';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { FilterGroupComponent } from '@shared/ui/filter-group/filter-group.component';
import { NoticeComponent } from '@shared/ui/notice/notice.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { LinksApi, LinksProblem, NOT_ANSWERED, problemOf, RefusedChange } from '../../data/links.api';
import {
  filterLinks,
  LinkFilter,
  NO_LINK_FILTER,
  offeredLanguages,
  offeredTypes,
  readLinkFilter,
  toLinkQueryParams,
} from '../../model/filter-links';
import { LINK_LANGUAGES, LINK_TYPES, TutorialLink } from '../../model/link';
import { LinkFormDialogComponent } from '../link-form-dialog/link-form-dialog.component';
import { LinkRowComponent } from '../link-row/link-row.component';
import { RemoveLinkDialogComponent } from '../remove-link-dialog/remove-link-dialog.component';
import { ReportLinkDialogComponent } from '../report-link-dialog/report-link-dialog.component';

/** The selection with the value added or taken out, in the fixed order. */
const toggle = <T extends string>(all: readonly { value: T }[], selected: readonly T[], value: string): T[] =>
  all.map((entry) => entry.value).filter((item) => selected.includes(item) !== (item === value));

/** The section "Tutorials" on the page of a game, in every state of its links. */
@Component({
  selector: 'app-tutorials-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    FilterGroupComponent,
    LinkFormDialogComponent,
    LinkRowComponent,
    NoticeComponent,
    RemoveLinkDialogComponent,
    ReportLinkDialogComponent,
    RouterLink,
    StatusMessageComponent,
  ],
  templateUrl: './tutorials-section.component.html',
  styleUrl: './tutorials-section.component.scss',
})
export class TutorialsSectionComponent {
  private readonly api = inject(LinksApi);
  private readonly injector = inject(Injector);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });

  readonly slug = input.required<string>();
  readonly gameName = input.required<string>();
  /** A game out of the public catalogue: only the admin reads its links, and nobody contributes. */
  readonly gameHidden = input(false);

  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');
  private readonly rows = viewChildren(LinkRowComponent);
  private readonly voteReader = signal<string | undefined>(undefined);

  /** Whose hidden list is read, so that it goes with the session. */
  private readonly hiddenReader = computed(() => (this.gameHidden() ? this.session.state().userId : undefined));
  protected readonly links = resource({
    params: () => ({ slug: this.slug(), hiddenReader: this.hiddenReader() }),
    loader: async ({ params, abortSignal }) => {
      const reader = this.session.state().userId;
      const links = params.hiddenReader === undefined
        ? await this.api.gameLinks(params.slug, abortSignal)
        : await this.api.hiddenGameLinks(params.slug, abortSignal);
      if (!abortSignal.aborted) this.voteReader.set(reader);
      return links;
    },
  });

  protected readonly visible = computed(() =>
    this.links.hasValue() ? this.links.value().filter((link) => link.removedAt === null) : [],
  );

  // The address is the only place where the filter is kept (D-08).
  protected readonly filter = computed(() => readLinkFilter(this.params()));
  protected readonly types = computed(() => offeredTypes(this.visible(), this.filter()));
  protected readonly languages = computed(() => offeredLanguages(this.visible(), this.filter()));
  protected readonly shown = computed(() => filterLinks(this.visible(), this.filter()));
  protected readonly active = computed(() => this.filter().types.length + this.filter().languages.length > 0);

  // Cosmetic only: the database decides who may add. Never a parameter of the read, or the list
  // would flash while the sign-in is checked.
  protected readonly account = computed(() => this.session.state().status);
  protected readonly canAdd = computed(() => !this.gameHidden() && ['member', 'admin'].includes(this.account()));
  protected readonly isAdmin = computed(() => this.account() === 'admin');
  // Derived from the account state, so that they are gone as soon as the person is no longer the admin.
  protected readonly removed = computed(() =>
    this.isAdmin() && this.links.hasValue() ? this.links.value().filter((link) => link.removedAt !== null) : [],
  );

  protected readonly formOpen = signal(false);
  /** The result of the last change, for the screen reader. It can name a removed link. */
  protected readonly announcement = linkedSignal({ source: this.isAdmin, computation: () => '' });
  /** The link whose removal is asked about. The dialog is outside the list, so reading again cannot close it. */
  protected readonly removing = signal<TutorialLink | null>(null);
  // A value, so that reading the session again without a change does not close the report form.
  private readonly reportContext = computed(() => `${this.slug()} ${this.session.state().userId} ${this.canAdd()}`);
  /** The link that is reported. Gone with another game, another reader or without the right to report. */
  protected readonly reporting = linkedSignal({
    source: this.reportContext,
    computation: (): TutorialLink | null => null,
  });
  /** What to announce once a dialog of a row has closed: behind an open one the page is inert. */
  private readonly toAnnounce = signal('');
  /** The link whose row leaves the list: its closed dialog leaves the focus on the heading. */
  private readonly goneId = signal<string | null>(null);
  // By the id of the link, as several rows can wait at once.
  protected readonly restoring = signal<ReadonlySet<string>>(new Set());
  protected readonly restoreFailed = signal<ReadonlySet<string>>(new Set());
  protected readonly voting = signal<ReadonlySet<string>>(new Set());
  protected readonly voteFailed = signal<ReadonlySet<string>>(new Set());
  protected readonly notAnswered = NOT_ANSWERED;
  /** The list is older than the last change. */
  private readonly stale = signal(false);
  /** The new link, while the dialog that added it is still open. */
  private readonly behindDialog = signal<string | undefined>(undefined);
  /** A link that has to be on the page, also against the filters; with `focus`, its title gets it. */
  private readonly wanted = signal<{ id: string; focus: boolean } | undefined>(undefined);

  /** The line above the list. Empty while there are no rows. */
  protected readonly count = computed(() => {
    if (!this.links.hasValue()) return '';
    const total = this.visible().length;
    if (total === 0) return '';
    const all = `${total} ${total === 1 ? 'link' : 'links'}`;
    return this.active() ? `${this.shown().length} of ${all}` : all;
  });

  constructor() {
    // The first read may have gone out before the sign-in was checked, so it may lack the removed
    // links. The state is no parameter of the resource, or the list would flash with every check.
    let wasAdmin = this.isAdmin();
    let wasEligible = this.canAdd();
    let previousReader = this.session.state().userId;
    effect(() => {
      const isAdmin = this.isAdmin();
      const eligible = this.canAdd();
      const reader = this.session.state().userId;
      if ((isAdmin && !wasAdmin) || (reader !== undefined && eligible && (!wasEligible || reader !== previousReader))) {
        this.stale.set(true);
      }
      wasAdmin = isAdmin;
      wasEligible = eligible;
      previousReader = reader;
    });
    // Waits for a running load: a reload during one would be dropped, and it may miss the new link.
    effect(() => {
      if (this.stale() && !this.links.isLoading()) {
        this.stale.set(false);
        this.links.reload();
      }
    });
    afterRenderEffect(() => {
      const wanted = this.wanted();
      if (!wanted) return;
      const link = this.visible().find((entry) => entry.id === wanted.id);
      // The filters would hide it. Its row is there in a later run.
      if (link && !filterLinks([link], this.filter()).length) {
        this.change(NO_LINK_FILTER);
        return;
      }
      const target = link ?? this.removed().find((entry) => entry.id === wanted.id);
      // By the object, as a restored link leaves its row under "Removed links" for one in the list.
      const row = this.rows().find((entry) => entry.link() === target);
      if (row) {
        if (wanted.focus) row.focusTitle();
      }
      // A read is still to come or on its way, or the row is not rendered yet.
      else if (this.stale() || this.links.isLoading() || target) return;
      // The link is gone.
      else if (wanted.focus) this.focusHeading();
      this.wanted.set(undefined);
    });
    // The visitor reads a fixed text; what really went wrong is for the console.
    effect(() => {
      const error = this.links.error();
      if (error) {
        console.error(error);
      }
    });
  }

  protected openForm(): void {
    // So that the next "Link added." is new to the screen reader.
    this.announcement.set('');
    this.formOpen.set(true);
  }

  protected added({ id }: { id: string }): void {
    this.stale.set(true);
    // Behind the open dialog the page is inert, where nothing is announced or focused.
    if (this.formOpen()) {
      this.behindDialog.set(id);
      return;
    }
    this.announcement.set('Link added.');
    // Too late to take the focus along.
    this.wanted.set({ id, focus: false });
  }

  protected formClosed(): void {
    const id = this.behindDialog();
    if (id === undefined) return;
    this.behindDialog.set(undefined);
    this.announcement.set('Link added.');
    this.wanted.set({ id, focus: true });
  }

  /** For a link that the database named when it refused the same address. */
  protected showLink(id: string): void {
    this.wanted.set({ id, focus: true });
    if (![...this.visible(), ...this.removed()].some((link) => link.id === id)) this.stale.set(true);
  }

  protected report(link: TutorialLink): void {
    this.announcement.set('');
    this.reporting.set(link);
  }

  protected reportSent(): void {
    this.toAnnounce.set('Report sent.');
  }

  protected reportAnsweredLate(text: string): void {
    // Behind an open dialog the page is inert, where nothing is announced.
    if (this.reporting() || this.removing()) this.toAnnounce.set(text);
    else this.announcement.set(text);
  }

  /** The link of the report has been removed or deleted, so the list is older than that. */
  protected reportedGone(): void {
    this.stale.set(true);
  }

  /** `sending`: the report is under way, so nobody knows yet whether it arrives. */
  protected reportClosed({ sending }: { sending: boolean }): void {
    const link = this.reporting();
    if (!link) {
      // The right to report went away under the open form.
      if (this.canAdd()) return;
      this.announcement.set(this.toAnnounce() || (sending ? '' : 'Your report was not sent.'));
      this.toAnnounce.set('');
      if (document.activeElement === document.body) this.focusHeading();
      return;
    }
    this.reporting.set(null);
    this.announcement.set(this.toAnnounce());
    this.toAnnounce.set('');
    const button = this.element.querySelector<HTMLElement>(`[data-report="${link.id}"]`);
    if (button) button.focus();
    else this.focusHeading();
  }

  protected ask(link: TutorialLink): void {
    this.announcement.set('');
    this.goneId.set(null);
    this.removing.set(link);
  }

  protected linkRemoved(link: TutorialLink): void {
    this.stale.set(true);
    const text = `"${link.title}" removed.`;
    if (this.removing()) this.toAnnounce.set(text);
    else this.announcement.set(text);
    if (this.removing() === link) this.goneId.set(link.id);
    // The question was closed meanwhile: the focus must not go with the row.
    else if (this.removeButton(link)?.closest('li')?.contains(document.activeElement)) this.focusHeading();
  }

  protected removalRefused({ id, problem }: RefusedChange): void {
    if (problem === 'linkRemoved' || problem === 'noSuchLink') this.stale.set(true);
    else if (problem !== 'notAllowed') return;
    const open = this.removing();
    if (!open) this.focusHeading();
    // A late answer about another link leaves the row of the open question as it is.
    else if (problem === 'notAllowed' || open.id === id) this.goneId.set(open.id);
  }

  protected removalClosed(): void {
    const link = this.removing();
    if (!link) return;
    this.removing.set(null);
    this.announcement.set(this.toAnnounce());
    this.toAnnounce.set('');
    // Also where the browser gives no focus back, and for a button that is gone.
    const button = link.id === this.goneId() ? null : this.removeButton(link);
    if (button) button.focus();
    else this.focusHeading();
  }

  protected canVote(link: TutorialLink): boolean {
    const reader = this.session.state().userId;
    return reader !== undefined && this.canAdd() && reader === this.voteReader() && link.voted !== undefined;
  }

  protected async vote(link: TutorialLink): Promise<void> {
    if (!this.canVote(link) || this.voting().has(link.id)) return;
    const reader = this.session.state().userId;
    this.mark(this.voting, link.id, true);
    this.mark(this.voteFailed, link.id, false);
    try {
      const answer = await this.api.setLinkVote(link.id, !link.voted);
      if (!this.links.hasValue() || !this.visible().some((entry) => entry.id === link.id)) return;
      const button = this.element.querySelector<HTMLButtonElement>(`[data-vote="${link.id}"]`);
      const focused = button !== null && document.activeElement === button;
      const stillReader = this.session.state().userId === reader && this.voteReader() === reader;
      if (this.links.isLoading()) this.stale.set(true);
      this.links.update((links) => links!.map((entry) => entry.id === link.id
        ? { ...entry, upvotes: answer.upvotes, voted: stillReader ? answer.voted : entry.voted }
        : entry).sort((a, b) => b.upvotes - a.upvotes || b.createdAt.getTime() - a.createdAt.getTime()
          || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)));
      if (focused) afterNextRender(() => {
        if (document.activeElement === document.body) {
          if (button.isConnected) button.focus({ preventScroll: true });
          else this.focusHeading({ preventScroll: true });
        }
      }, { injector: this.injector });
    } catch (error) {
      const problem = problemOf(error);
      if (problem === 'linkRemoved' || problem === 'noSuchLink') this.stale.set(true);
      if (problem === 'notAllowed') void this.session.refresh();
      this.mark(this.voteFailed, link.id, true);
    } finally {
      this.mark(this.voting, link.id, false);
    }
  }

  private removeButton(link: TutorialLink): HTMLElement | null {
    return this.element.querySelector(`[data-remove="${link.id}"]`);
  }

  /** Without a question: the link can be removed again. */
  protected async restore(link: TutorialLink): Promise<void> {
    if (this.restoring().has(link.id)) return;
    this.mark(this.restoring, link.id, true);
    this.mark(this.restoreFailed, link.id, false);
    this.announcement.set('');
    try {
      await this.api.restoreLink(link.id);
      this.announcement.set(`"${link.title}" restored.`);
      this.showRestored(link.id);
    } catch (error) {
      await this.restoreRefused(link.id, problemOf(error));
    }
    this.mark(this.restoring, link.id, false);
  }

  /** Puts the row back at once; it keeps its place, as the list holds the removed links too. */
  private showRestored(id: string): void {
    // Not so on the page of another game, or while there is no list.
    if (!this.links.hasValue() || !this.links.value().some((link) => link.id === id)) return;
    // Setting the value ends a running read, so that one starts again.
    if (this.links.isLoading()) this.stale.set(true);
    this.links.update((links) =>
      links!.map((link) => (link.id === id ? { ...link, removedAt: null, removalReason: null } : link)),
    );
    this.wanted.set({ id, focus: true });
  }

  private async restoreRefused(id: string, problem: LinksProblem): Promise<void> {
    // Restored or deleted meanwhile, for example in a second window: the list shows what is left.
    if (problem === 'noSuchLink') {
      this.stale.set(true);
      this.focusHeading();
      return;
    }
    if (problem === 'notAllowed') {
      // The session may not know yet that this person is no longer the admin.
      await this.session.refresh();
      if (!this.isAdmin()) return this.focusHeading();
    }
    this.mark(this.restoreFailed, id, true);
  }

  private mark(ids: WritableSignal<ReadonlySet<string>>, id: string, on: boolean): void {
    ids.update((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  protected toggleType(value: string): void {
    this.keepFocus(offeredTypes(this.visible(), NO_LINK_FILTER), value);
    this.change({ ...this.filter(), types: toggle(LINK_TYPES, this.filter().types, value) });
  }

  protected toggleLanguage(value: string): void {
    this.keepFocus(offeredLanguages(this.visible(), NO_LINK_FILTER), value);
    this.change({ ...this.filter(), languages: toggle(LINK_LANGUAGES, this.filter().languages, value) });
  }

  protected clearFilters(): void {
    this.change(NO_LINK_FILTER);
    // The pressed button disappears with the filters, so the focus would be lost.
    this.focusHeading({ preventScroll: true });
  }

  protected focusHeading(options?: FocusOptions): void {
    this.heading().nativeElement.focus(options);
  }

  protected reload(): void {
    // The pressed button disappears with the error box. The heading stays in every state.
    this.focusHeading({ preventScroll: true });
    this.links.reload();
  }

  /** Writes the filter into the address, without a history entry and without scrolling. */
  private change(filter: LinkFilter): void {
    // "Back to games" reads the state of the history entry, which a navigation replaces.
    const state = this.location.getState() as { fromCatalogue?: boolean } | null;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: toLinkQueryParams(filter),
      replaceUrl: true,
      scroll: 'manual',
      state: { fromCatalogue: !!state?.fromCatalogue },
    });
  }

  /** A value that no link has is offered only while selected, so releasing it removes its button. */
  private keepFocus(ofTheLinks: readonly { value: string }[], pressed: string): void {
    if (!ofTheLinks.some((option) => option.value === pressed)) {
      this.focusHeading({ preventScroll: true });
    }
  }
}
