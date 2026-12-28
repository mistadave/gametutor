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
import { FieldTree, form, FormField, FormRoot, required, validate } from '@angular/forms/signals';
import { ActivatedRoute, Router } from '@angular/router';

import { SessionService } from '@core/session.service';
import { ShellMessages } from '@core/shell-messages.service';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { CheckboxComponent } from '@shared/ui/checkbox/checkbox.component';
import { InputFieldComponent } from '@shared/ui/input-field/input-field.component';
import { NoticeComponent } from '@shared/ui/notice/notice.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { LinkProblem, LinkProblemComponent } from '../../components/link-problem/link-problem.component';
import { LinkStepComponent } from '../../components/link-step/link-step.component';
import { AccountError } from '../../data/account-error';
import { AccountApi } from '../../data/account.api';
import { PASSWORD_REFUSALS, passwordProblem } from '../../model/credentials';
import { linkProgress, LinkProgress, readLink } from '../../model/one-time-link';

interface PasswordDraft {
  password: string;
}

type View =
  | Exclude<LinkProgress, { step: 'idle' }>
  | { step: LinkProblem | 'unknown' | 'ready' | 'joining' };

/** The page behind a recovery link. Opening it does nothing with the token; only the click does. */
@Component({
  selector: 'app-new-password-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    CheckboxComponent,
    FormField,
    FormRoot,
    InputFieldComponent,
    LinkProblemComponent,
    LinkStepComponent,
    NoticeComponent,
    StatusMessageComponent,
  ],
  templateUrl: './new-password-page.component.html',
  styleUrl: './new-password-page.component.scss',
})
export class NewPasswordPageComponent {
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
  protected readonly showPassword = signal(false);
  /** A failure of the whole form. Not a form error: that would block the next try. */
  protected readonly problem = signal('');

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
    if (link) return { step: status === 'joining' ? 'ready' : 'signOutFirst' };
    if (status === 'joining') return { step: 'joining' };
    // The link was used and the password is still missing, for example after a reload.
    return this.session.passwordPending() ? { step: 'accepted', email: email ?? '' } : { step: 'signedIn' };
  });

  private readonly draft = signal<PasswordDraft>({ password: '' });

  protected readonly passwordForm = form(
    this.draft,
    (path) => {
      required(path.password, { message: 'Enter your password.' });
      validate(path.password, ({ value }) => {
        const message = value() && passwordProblem(value());
        return message ? { kind: 'rule', message } : undefined;
      });
    },
    {
      submission: {
        action: (tree) => this.save(tree),
        onInvalid: (tree) => tree.password().focusBoundControl(),
      },
    },
  );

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
    // Somebody who has not finished joining has the join page for a password.
    effect(() => {
      if (this.view().step === 'joining') {
        void this.router.navigate(['/join'], { replaceUrl: true });
      }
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
      // The session has to know the account before it can be marked.
      await this.session.refresh();
      // Another link may have been opened meanwhile: its step stays.
      if (this.progress() !== pending) {
        return;
      }
      if (!joined) {
        await this.router.navigate(['/join'], { replaceUrl: true });
        return;
      }
      this.session.markPasswordPending();
      this.passwordForm().reset({ password: '' });
      this.problem.set('');
      this.progress.set({ step: 'accepted', email });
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

  private async save(tree: FieldTree<PasswordDraft>) {
    const view = this.view();
    if (view.step !== 'accepted') return undefined;
    // Saving removes the mark: the form stays until the page is left.
    this.progress.set(view);
    this.problem.set('');
    try {
      await this.account.setPassword(this.draft().password);
    } catch (error) {
      const problem = error instanceof AccountError ? error.problem : 'unreachable';
      if (problem === 'passwordShort' || problem === 'passwordLong' || problem === 'passwordWeak') {
        tree.password().focusBoundControl();
        return { kind: 'server', message: PASSWORD_REFUSALS[problem], fieldTree: tree.password };
      }
      if (problem === 'linkDead') {
        this.progress.set({ step: 'dead' });
      } else {
        this.problem.set(
          problem === 'tooMany'
            ? 'Too many attempts. Wait a few minutes and try again.'
            : "That didn't work. The server is not responding. Check your connection and try again.",
        );
      }
      return undefined;
    }

    this.session.clearPasswordPending();
    this.messages.showOnNextPage('Your password is saved. You are signed in.');
    await this.router.navigate(['/games'], { replaceUrl: true });
    return undefined;
  }
}
