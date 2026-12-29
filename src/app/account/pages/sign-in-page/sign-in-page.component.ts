import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { email, FieldTree, form, FormField, FormRoot, required } from '@angular/forms/signals';
import { PRIMARY_OUTLET, Router, RouterLink } from '@angular/router';

import { SessionService } from '@core/session.service';
import { ShellMessages } from '@core/shell-messages.service';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { CheckboxComponent } from '@shared/ui/checkbox/checkbox.component';
import { InputFieldComponent } from '@shared/ui/input-field/input-field.component';
import { NoticeComponent } from '@shared/ui/notice/notice.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { AccountError } from '../../data/account-error';
import { AccountApi } from '../../data/account.api';

interface Credentials {
  email: string;
  password: string;
}

const AUTH_PAGES = ['sign-in', 'join', 'new-password'];

@Component({
  selector: 'app-sign-in-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, CheckboxComponent, FormField, FormRoot, InputFieldComponent, NoticeComponent,
    RouterLink, StatusMessageComponent],
  templateUrl: './sign-in-page.component.html',
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--space-lg);
      max-width: var(--form-width);
      margin: 0 auto;
    }

    h1, p { margin: 0; }
    .help { color: var(--color-text-muted); }
  `,
})
export class SignInPageComponent {
  private readonly account = inject(AccountApi);
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);
  private readonly messages = inject(ShellMessages);
  private readonly previousPage = this.router.currentNavigation()?.previousNavigation?.finalUrl;
  private readonly credentials = signal<Credentials>({ email: '', password: '' });

  protected readonly showPassword = signal(false);
  protected readonly problem = signal('');
  protected readonly state = this.session.state;
  protected readonly signInForm = form(this.credentials, (path) => {
    required(path.email, { message: 'Enter your email address.' });
    email(path.email, { message: 'Enter a valid email address, like name@example.com.' });
    required(path.password, { message: 'Enter your password.' });
  }, {
    submission: {
      action: (tree) => this.signIn(tree),
      onInvalid: (tree) => tree().errorSummary()[0]?.fieldTree().focusBoundControl(),
    },
  });

  private async signIn(tree: FieldTree<Credentials>): Promise<void> {
    this.problem.set('');
    const { email, password } = this.credentials();
    try {
      await this.account.signIn(email.trim(), password);
    } catch (error) {
      const problem = error instanceof AccountError ? error.problem : 'unreachable';
      if (problem === 'wrongCredentials') {
        this.problem.set('Email or password is wrong.');
        tree.password().reset('');
        tree.password().focusBoundControl();
      } else {
        this.problem.set(problem === 'tooMany'
          ? 'Too many attempts. Wait a few minutes and try again.'
          : "That didn't work. The server is not responding. Check your connection and try again.");
      }
      return;
    }

    const state = await this.session.refresh();
    if (state.pseudonym) this.messages.announce(`You are signed in as ${state.pseudonym}.`);
    const previousPath = this.previousPage?.root.children[PRIMARY_OUTLET]?.segments[0]?.path;
    const fallback = previousPath && this.previousPage && !AUTH_PAGES.includes(previousPath)
      ? this.previousPage : '/games';
    await this.router.navigateByUrl(state.status === 'joining' ? '/join' : fallback, { replaceUrl: true });
  }
}
