import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** Why the link of the address cannot be used, or why there is none to use. */
export type LinkProblem = 'dead' | 'incomplete' | 'signOutFirst' | 'signedIn';

/** The message boxes for links, shared by the pages for invite and recovery links. */
@Component({
  selector: 'app-link-problem',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
})
export class LinkProblemComponent {
  readonly kind = input.required<'invite' | 'recovery'>();
  readonly problem = input.required<LinkProblem>();
  readonly pseudonym = input<string>();
  readonly pending = input<boolean>(false);
  readonly signOut = output<void>();
}
