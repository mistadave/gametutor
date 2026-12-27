import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { FieldTree, form, FormField, FormRoot, required, validate } from '@angular/forms/signals';

import { ButtonComponent } from '@shared/ui/button/button.component';
import { CheckboxComponent } from '@shared/ui/checkbox/checkbox.component';
import { InputFieldComponent } from '@shared/ui/input-field/input-field.component';
import { NoticeComponent } from '@shared/ui/notice/notice.component';
import { AccountError, AccountProblem } from '../../data/account-error';
import { AccountApi } from '../../data/account.api';
import { normalisePseudonym, passwordProblem, PSEUDONYM_LETTERS, pseudonymProblem } from '../../model/credentials';

interface JoinData {
  pseudonym: string;
  password: string;
  accepted: boolean;
}

/** What the server can refuse about one field. */
const FIELD_PROBLEMS: Partial<Record<AccountProblem, [keyof JoinData, string]>> = {
  nameTaken: ['pseudonym', 'That pseudonym is taken or too close to another one. Choose a different one.'],
  nameInvalid: ['pseudonym', PSEUDONYM_LETTERS],
  passwordShort: ['password', 'Use at least 10 characters.'],
  passwordLong: ['password', 'Use at most 72 characters. Letters like ä or é count twice.'],
  passwordWeak: ['password', 'This password is too easy to guess. Choose another one.'],
};

const asError = (message: string | null) => (message ? { kind: 'rule', message } : undefined);

/** Step 2 of joining. The password is saved first: the database cannot know whether one was chosen. */
@Component({
  selector: 'app-join-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, CheckboxComponent, FormField, FormRoot, InputFieldComponent, NoticeComponent],
  templateUrl: './join-form.component.html',
})
export class JoinFormComponent {
  private readonly account = inject(AccountApi);

  readonly email = input.required<string>();
  readonly joined = output<string>();
  /** The invite was removed while the form was open. */
  readonly linkDead = output<void>();

  protected readonly showPassword = signal(false);
  /** A failure of the whole form. Not a form error: that would block the next try. */
  protected readonly problem = signal('');

  private readonly data = signal<JoinData>({ pseudonym: '', password: '', accepted: false });

  protected readonly joinForm = form(
    this.data,
    (path) => {
      required(path.pseudonym, { message: 'Enter a pseudonym.' });
      validate(path.pseudonym, ({ value }) => asError(pseudonymProblem(value())));
      required(path.password, { message: 'Enter your password.' });
      validate(path.password, ({ value }) => asError(passwordProblem(value())));
      required(path.accepted, { message: 'Accept the user guidelines to join.' });
    },
    {
      submission: {
        action: (tree) => this.join(tree),
        onInvalid: (tree) => tree().errorSummary()[0]?.fieldTree().focusBoundControl(),
      },
    },
  );

  private async join(tree: FieldTree<JoinData>) {
    this.problem.set('');
    const { pseudonym, password } = this.data();
    try {
      await this.account.setPassword(password);
      await this.account.joinPortal(pseudonym);
      this.joined.emit(normalisePseudonym(pseudonym));
    } catch (error) {
      const problem = error instanceof AccountError ? error.problem : 'unreachable';
      const refused = FIELD_PROBLEMS[problem];
      if (refused) {
        const [name, message] = refused;
        tree[name]().focusBoundControl();
        return { kind: 'server', message, fieldTree: tree[name] };
      }
      if (problem === 'linkDead') {
        this.linkDead.emit();
      } else {
        this.problem.set(
          problem === 'tooMany'
            ? 'Too many attempts. Wait a few minutes and try again.'
            : "That didn't work. The server is not responding. Check your connection and try again.",
        );
      }
    }
    return undefined;
  }
}
