import { ChangeDetectionStrategy, Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FieldTree, form, FormField, FormRoot, required, validate } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';

import { SessionService } from '@core/session.service';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { InputFieldComponent } from '@shared/ui/input-field/input-field.component';
import { NoticeComponent } from '@shared/ui/notice/notice.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { AccountError, AccountProblem } from '../../data/account-error';
import { AccountApi } from '../../data/account.api';
import { normalisePseudonym, PSEUDONYM_LETTERS, PSEUDONYM_LIMIT, pseudonymProblem } from '../../model/credentials';

interface PseudonymDraft {
  pseudonym: string;
}

/** What the server can refuse about the pseudonym. */
const REFUSALS: Partial<Record<AccountProblem, string>> = {
  nameTaken: 'That pseudonym is taken or too close to another one. Choose a different one.',
  nameInvalid: PSEUDONYM_LETTERS,
  nameLimit: PSEUDONYM_LIMIT,
};

@Component({
  selector: 'app-account-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, FormField, FormRoot, InputFieldComponent, NoticeComponent, RouterLink, StatusMessageComponent],
  templateUrl: './account-page.component.html',
  styleUrl: './account-page.component.scss',
})
export class AccountPageComponent {
  private readonly session = inject(SessionService);
  private readonly account = inject(AccountApi);
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');
  private readonly draft = signal<PseudonymDraft>({ pseudonym: '' });

  protected readonly state = this.session.state;
  protected readonly loading = signal(true);
  protected readonly problem = signal('');
  protected readonly saved = signal(false);
  protected readonly pseudonymForm = form(this.draft, (path) => {
    required(path.pseudonym, { message: 'Enter a pseudonym.' });
    validate(path.pseudonym, ({ value }) => {
      const message = value() && pseudonymProblem(value());
      return message ? { kind: 'rule', message } : undefined;
    });
  }, {
    submission: {
      action: (tree) => this.save(tree),
      onInvalid: (tree) => tree.pseudonym().focusBoundControl(),
    },
  });

  constructor() {
    void this.load();
  }

  protected reload(): void {
    this.heading()?.nativeElement.focus({ preventScroll: true });
    void this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    const state = await this.session.refresh();
    this.draft.set({ pseudonym: state.pseudonym ?? '' });
    this.loading.set(false);
  }

  private async save(tree: FieldTree<PseudonymDraft>) {
    const { status } = this.state();
    if (status !== 'member' && status !== 'admin') return undefined;
    this.problem.set('');
    this.saved.set(false);
    const { pseudonym } = this.draft();
    try {
      await this.account.changePseudonym(pseudonym);
    } catch (error) {
      const problem = error instanceof AccountError ? error.problem : 'unreachable';
      const message = REFUSALS[problem];
      if (message) {
        if (this.draft().pseudonym !== pseudonym) return undefined;
        tree.pseudonym().focusBoundControl();
        return { kind: 'server', message, fieldTree: tree.pseudonym };
      }
      if (problem === 'notAllowed') {
        const state = await this.session.refresh();
        if (state.status === 'suspended' || state.status === 'detailsUnavailable') {
          this.heading()?.nativeElement.focus({ preventScroll: true });
          return undefined;
        }
      }
      this.problem.set(problem === 'tooMany'
        ? 'Too many attempts. Wait a few minutes and try again.'
        : "That didn't work. The server is not responding. Check your connection and try again.");
      return undefined;
    }

    const state = await this.session.refresh();
    if (this.draft().pseudonym === pseudonym) {
      tree.pseudonym().reset(state.pseudonym ?? normalisePseudonym(pseudonym));
    }
    this.saved.set(true);
    return undefined;
  }
}
