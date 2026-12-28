import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';

import { SessionService } from '@core/session.service';
import { ShellMessages } from '@core/shell-messages.service';
import { withAppName } from '@core/title.strategy';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { JoinFormComponent } from '../../components/join-form/join-form.component';
import { LinkProblem, LinkProblemComponent } from '../../components/link-problem/link-problem.component';
import { LinkStepComponent } from '../../components/link-step/link-step.component';
import { AccountError } from '../../data/account-error';
import { AccountApi } from '../../data/account.api';
import { linkProgress, LinkProgress, readLink } from '../../model/one-time-link';

type View =
  | Exclude<LinkProgress, { step: 'idle' }>
  | { step: LinkProblem | 'unknown' | 'ready' };

/** The page behind an invite link. Opening it does nothing with the token; only the click does. */
@Component({
  selector: 'app-join-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [JoinFormComponent, LinkProblemComponent, LinkStepComponent, StatusMessageComponent],
  templateUrl: './join-page.component.html',
  styleUrl: './join-page.component.scss',
})
export class JoinPageComponent {
  private readonly account = inject(AccountApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly session = inject(SessionService);
  private readonly messages = inject(ShellMessages);
  private readonly fragment = toSignal(this.route.fragment, { requireSync: true });
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');
  private readonly linkStep = viewChild(LinkStepComponent);
  private focusLinkStep = false;

  private readonly link = computed(() => readLink(this.fragment()));
  private readonly progress = linkProgress(this.link, computed(() => this.session.state().status === 'signedOut'));

  protected readonly state = this.session.state;
  protected readonly signingOut = signal(false);
  private readonly reloading = signal(false);

  /** Until the link is pressed the session decides, from then on the progress. */
  protected readonly view = computed<View>(() => {
    if (this.signingOut()) return { step: 'signOutFirst' };
    const progress = this.progress();
    if (progress.step !== 'idle') return progress;

    const { status, email } = this.state();
    const link = this.link();
    if (status === 'unknown' || this.reloading()) return { step: 'unknown' };
    // Not even that somebody is signed in: the next reading of the account decides.
    if (status === 'detailsUnavailable' && !link) return { step: 'unavailable' };
    if (status === 'signedOut') return { step: link ? 'ready' : 'incomplete' };
    // Joining was interrupted: the session is there, so the form is.
    if (status === 'joining') return link ? { step: 'ready' } : { step: 'accepted', email: email ?? '' };
    return { step: link ? 'signOutFirst' : 'signedIn' };
  });

  constructor() {
    // After a press, the heading of the second step takes the focus from the button that disappeared.
    afterRenderEffect(() => {
      const heading = this.heading()?.nativeElement;
      if (heading && untracked(this.progress).step === 'accepted') {
        heading.focus({ preventScroll: true });
      }
    });
    // So does the first step when it replaces "Sign out and continue".
    afterRenderEffect(() => {
      const step = this.linkStep();
      if (step && this.focusLinkStep) {
        this.focusLinkStep = false;
        step.focusHeading();
      }
    });
    const title = inject(Title);
    // Set here and not by the route: one path has two titles.
    effect(() => {
      const accepted = this.view().step === 'accepted';
      title.setTitle(withAppName(accepted ? 'Create your account' : 'Accept invitation'));
    });
  }

  protected async accept(): Promise<void> {
    const link = this.link();
    const { step } = this.view();
    if (!link || (step !== 'ready' && step !== 'unreachable')) {
      return;
    }
    const pending: LinkProgress = { step: 'checking' };
    this.progress.set(pending);
    try {
      const { email, joined } = await this.account.acceptLink(link.tokenHash, link.type);
      // Another link may have been opened meanwhile: its step stays.
      if (this.progress() !== pending) {
        return;
      }
      if (joined) {
        const { pseudonym } = await this.session.refresh();
        if (pseudonym) this.messages.announce(`You are signed in as ${pseudonym}.`);
        await this.leave();
        return;
      }
      this.progress.set({ step: 'accepted', email });
      void this.session.refresh();
      // The used token leaves the address bar and the history.
      await this.router.navigate([], { relativeTo: this.route, replaceUrl: true });
    } catch (error) {
      if (this.progress() !== pending) {
        return;
      }
      const problem = error instanceof AccountError ? error.problem : 'unreachable';
      this.progress.set(
        problem === 'linkDead' ? { step: 'dead' } : { step: 'unreachable', tooMany: problem === 'tooMany' },
      );
    }
  }

  protected async finish(pseudonym: string, email: string): Promise<void> {
    // Joining makes the account a member: the form stays until the page is left.
    this.progress.set({ step: 'accepted', email });
    const state = await this.session.refresh();
    this.messages.showOnNextPage(`Welcome, ${state.pseudonym ?? pseudonym}. You are signed in.`);
    await this.leave();
  }

  protected async reload(): Promise<void> {
    this.reloading.set(true);
    await this.session.refresh();
    this.reloading.set(false);
  }

  protected async signOutAndContinue(): Promise<void> {
    this.signingOut.set(true);
    this.focusLinkStep = true;
    await this.session.signOut();
    this.messages.announce('You are signed out.');
    this.signingOut.set(false);
  }

  protected showDeadLink(): void {
    this.progress.set({ step: 'dead' });
  }

  /** A used token must not stay in the history. */
  private leave(): Promise<boolean> {
    return this.router.navigate(['/games'], { replaceUrl: true });
  }
}
