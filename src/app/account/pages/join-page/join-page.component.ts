import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { SessionService } from '@core/session.service';
import { ShellMessages } from '@core/shell-messages.service';
import { withAppName } from '@core/title.strategy';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { JoinFormComponent } from '../../components/join-form/join-form.component';
import { LinkStepComponent } from '../../components/link-step/link-step.component';
import { AccountError } from '../../data/account-error';
import { AccountApi } from '../../data/account.api';

interface Link {
  tokenHash: string;
  type: 'invite' | 'recovery';
}

type View =
  | { step: 'ready' | 'checking' | 'unreachable'; link: Link }
  | { step: 'dead' }
  | { step: 'incomplete' }
  | { step: 'accepted'; email: string };

/** The page behind an invite link. Opening it does nothing with the token; only the click does. */
@Component({
  selector: 'app-join-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, JoinFormComponent, LinkStepComponent, RouterLink, StatusMessageComponent],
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
  private readonly message = viewChild(StatusMessageComponent);

  /** The one-time token of the address, or null if it holds none the page accepts. */
  private readonly link = computed<Link | null>(() => {
    const params = new URLSearchParams(this.fragment() ?? '');
    const tokenHash = params.get('token_hash');
    const type = params.get('type');
    return tokenHash && (type === 'invite' || type === 'recovery') ? { tokenHash, type } : null;
  });

  /** Starts over when the address brings another link. An accepted one stays without it. */
  protected readonly view = linkedSignal<Link | null, View>({
    source: this.link,
    computation: (link, previous) => {
      if (link) {
        return { step: 'ready', link };
      }
      return previous?.value.step === 'accepted' ? previous.value : { step: 'incomplete' };
    },
  });

  constructor() {
    // The heading of the second step takes the focus from the button that disappeared.
    afterRenderEffect(() => this.heading()?.nativeElement.focus({ preventScroll: true }));
    // So does the message about a dead link, which replaces the first step.
    afterRenderEffect(() => {
      if (this.view().step === 'dead') {
        this.message()?.focusHeading();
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
    const view = this.view();
    if (view.step !== 'ready' && view.step !== 'unreachable') {
      return;
    }
    const pending: View = { step: 'checking', link: view.link };
    this.view.set(pending);
    try {
      const { email, joined } = await this.account.acceptLink(view.link.tokenHash, view.link.type);
      // Another link may have been opened meanwhile: its step stays.
      if (this.view() === pending) {
        if (joined) {
          await this.enter();
          return;
        }
        this.view.set({ step: 'accepted', email });
        void this.session.refresh();
        // The used token leaves the address bar and the history.
        await this.router.navigate([], { relativeTo: this.route, replaceUrl: true });
      }
    } catch (error) {
      if (this.view() !== pending) {
        return;
      }
      if (error instanceof AccountError && error.problem === 'linkDead') {
        this.view.set({ step: 'dead' });
      } else {
        this.view.set({ step: 'unreachable', link: view.link });
      }
    }
  }

  /** A member: the used token must not stay in the history. */
  protected async enter(pseudonym?: string): Promise<boolean> {
    const state = await this.session.refresh();
    if (pseudonym) this.messages.showOnNextPage(`Welcome, ${state.pseudonym ?? pseudonym}. You are signed in.`);
    return this.router.navigate(['/games'], { replaceUrl: true });
  }

  protected showDeadLink(): void {
    this.view.set({ step: 'dead' });
  }
}
