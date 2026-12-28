import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { FieldTree, form, FormField, FormRoot, required, validate } from '@angular/forms/signals';

import { SessionService } from '@core/session.service';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { InputFieldComponent } from '@shared/ui/input-field/input-field.component';
import { NoticeComponent } from '@shared/ui/notice/notice.component';
import { CreatedLink, MembersApi, NOT_ANSWERED, problemOf } from '../../data/members.api';

interface InviteData {
  email: string;
}

/** As the function checks it, so that an address it would refuse is not sent. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NOT_AN_ADDRESS = 'Enter a valid email address, like name@example.com.';

/** Creates the invite link for an address. It reports the link and keeps nothing of it. */
@Component({
  selector: 'app-invite-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, FormField, FormRoot, InputFieldComponent, NoticeComponent],
  template: `
    <form class="form" [formRoot]="inviteForm">
      <app-input-field
        label="Email"
        type="email"
        autocomplete="off"
        hint="No email is sent. You copy the link and send it yourself."
        [plain]="true"
        [formField]="inviteForm.email"
      />
      @if (problem()) {
        <app-notice kind="alert" role="alert"><p>{{ problem() }}</p></app-notice>
      }
      <button appButton variant="primary" type="submit" [attr.aria-disabled]="pending() || busy() || null">
        {{ inviteForm().submitting() ? 'Creating link…' : 'Create invite link' }}
      </button>
    </form>
  `,
})
export class InviteFormComponent {
  private readonly members = inject(MembersApi);
  private readonly session = inject(SessionService);
  private readonly emailField = viewChild.required(InputFieldComponent);

  /** A link of somebody's row is being created or shown: none can be asked for now. */
  readonly busy = input<boolean>(false);
  readonly created = output<{ email: string; link: CreatedLink }>();
  /** A link is being created here. */
  readonly pending = computed((): boolean => this.inviteForm().submitting());

  /** A failure of the whole form. Not a form error: that would block the next try. */
  protected readonly problem = signal('');

  private readonly data = signal<InviteData>({ email: '' });

  protected readonly inviteForm = form(
    this.data,
    (path) => {
      required(path.email, { message: NOT_AN_ADDRESS });
      validate(path.email, ({ value }) =>
        value() && !EMAIL.test(value().trim()) ? { kind: 'rule', message: NOT_AN_ADDRESS } : undefined,
      );
    },
    {
      submission: {
        action: (tree) => this.invite(tree),
        onInvalid: (tree) => tree.email().focusBoundControl(),
      },
    },
  );

  focus(): void {
    this.emailField().focus();
  }

  private async invite(tree: FieldTree<InviteData>) {
    if (this.busy()) return undefined;
    this.problem.set('');
    const email = this.data().email.trim();
    try {
      const link = await this.members.createInvite(email);
      tree.email().reset('');
      this.created.emit({ email, link });
    } catch (error) {
      const problem = problemOf(error);
      if (problem === 'alreadyMember' || problem === 'invalidRequest') {
        tree.email().focusBoundControl();
        const message =
          problem === 'alreadyMember'
            ? 'This address already has an account. Use "Create recovery link" in the member list.'
            : NOT_AN_ADDRESS;
        return { kind: 'server', message, fieldTree: tree.email };
      }
      this.problem.set(NOT_ANSWERED);
      // No longer the admin, or signed out: the gate around the page says so once the session knows.
      if (problem === 'notAdmin') await this.session.refresh();
    }
    return undefined;
  }
}
