import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterOutlet } from '@angular/router';

import { SessionService } from './core/session.service';
import { ButtonComponent } from './shared/ui/button/button.component';
import { StatusMessageComponent } from './shared/ui/status-message/status-message.component';

@Component({
  selector: 'app-access-gate',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, RouterLink, RouterOutlet, StatusMessageComponent],
  template: `
    @switch (view()) {
      @case ('checking') {
        <app-status-message kind="loading" text="Checking your sign-in…" />
      }
      @case ('signIn') {
        <app-status-message kind="empty" icon="warning-diamond" heading="Sign in to continue"
          [headingLevel]="1" text="You need to be signed in to see this page.">
          <a appButton variant="primary" routerLink="/sign-in">Sign in</a>
        </app-status-message>
      }
      @case ('finishJoining') {
        <app-status-message kind="empty" icon="warning-diamond" heading="Finish joining first"
          [headingLevel]="1" text="Create your account to open this page.">
          <a appButton variant="primary" routerLink="/join">Finish joining</a>
        </app-status-message>
      }
      @case ('detailsUnavailable') {
        <app-status-message kind="error" heading="Your account can't be loaded" [headingLevel]="1"
          text="The server is not responding. It may be paused after a quiet period. Try again in a few minutes. If it still fails, tell the group's admin.">
          <button appButton variant="primary" type="button" (click)="reload()">Reload account</button>
        </app-status-message>
      }
      @case ('forbidden') {
        <app-status-message kind="empty" icon="warning-diamond" heading="You can't open this page"
          [headingLevel]="1" text="Only the admin can open this page.">
          <a appButton variant="primary" routerLink="/games">Back to games</a>
        </app-status-message>
      }
      @case ('page') {
        <router-outlet />
      }
    }
  `,
})
export class AccessGateComponent {
  private readonly session = inject(SessionService);
  private readonly access = inject(ActivatedRoute).snapshot.data['access'];
  private readonly checking = signal(false);

  protected readonly view = computed(() => {
    const { status } = this.session.state();
    if (this.checking() || status === 'unknown') return 'checking';
    if (status === 'signedOut') return 'signIn';
    if (this.access === 'signedIn') return status === 'joining' ? 'finishJoining' : 'page';
    if (this.access === 'admin') {
      if (status === 'admin') return 'page';
      if (status === 'detailsUnavailable') return 'detailsUnavailable';
    }
    return 'forbidden';
  });

  protected async reload(): Promise<void> {
    if (this.checking()) return;
    this.checking.set(true);
    await this.session.refresh();
    this.checking.set(false);
  }
}
