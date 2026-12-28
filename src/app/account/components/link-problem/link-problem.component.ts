import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, input, output, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ButtonComponent } from '@shared/ui/button/button.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';

/**
 * Why the link of the address cannot be used, or why there is none to use. `unavailable`: without a
 * link and without the account, nothing is known to say.
 */
export type LinkProblem = 'dead' | 'incomplete' | 'signOutFirst' | 'signedIn' | 'unavailable';

/** The message boxes for links, shared by the pages for invite and recovery links. */
@Component({
  selector: 'app-link-problem',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, RouterLink, StatusMessageComponent],
  template: `
    <app-status-message
      [kind]="problem() === 'unavailable' ? 'error' : 'empty'"
      icon="warning-diamond"
      [headingLevel]="1"
      [heading]="content().heading"
      [text]="content().text"
    >
      @if (problem() === 'signOutFirst') {
        <button appButton variant="primary" type="button" [attr.aria-disabled]="pending() || null" (click)="press()">
          Sign out and continue
        </button>
        <a appButton routerLink="/games">Back to games</a>
      } @else if (problem() === 'unavailable') {
        <button appButton variant="primary" type="button" (click)="reload.emit()">Reload account</button>
      } @else {
        <a appButton variant="primary" routerLink="/games">Back to games</a>
      }
    </app-status-message>
  `,
})
export class LinkProblemComponent {
  readonly kind = input.required<'invite' | 'recovery'>();
  readonly problem = input.required<LinkProblem>();
  readonly pseudonym = input<string>();
  readonly pending = input<boolean>(false);
  readonly signOut = output<void>();
  readonly reload = output<void>();

  private readonly message = viewChild.required(StatusMessageComponent);

  protected readonly content = computed(() => {
    const signedInAs = this.pseudonym() ? `You are signed in as ${this.pseudonym()}.` : 'You are signed in.';
    switch (this.problem()) {
      case 'unavailable':
        // The words of the access gate.
        return {
          heading: "Your account can't be loaded",
          text: "The server is not responding. It may be paused after a quiet period. Try again in a few minutes. If it still fails, tell the group's admin.",
        };
      case 'dead':
        return {
          heading: `This ${this.kind()} link no longer works`,
          text: 'It may have expired, been used already or been replaced by a newer one. Ask the admin for a new link.',
        };
      case 'incomplete':
        return { heading: 'This link is incomplete', text: 'Open the link exactly as the admin sent it.' };
      case 'signOutFirst':
        return { heading: 'Sign out to use this link', text: signedInAs };
      case 'signedIn':
        // Without a token, the page for recovery links has nothing to offer a signed-in member.
        return this.kind() === 'recovery'
          ? { heading: 'You need a recovery link', text: 'Ask the admin for one.' }
          : { heading: 'You are already signed in', text: signedInAs };
    }
  });

  constructor() {
    // A dead link replaces what was pressed, so its message takes the focus.
    afterRenderEffect(() => {
      if (this.problem() === 'dead') {
        this.message().focusHeading();
      }
    });
  }

  protected press(): void {
    if (!this.pending()) {
      this.signOut.emit();
    }
  }
}
