import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';

import { AppHeaderComponent } from './app-header.component';
import { SessionService } from './core/session.service';
import { ShellMessages } from './core/shell-messages.service';
import { NoticeComponent } from './shared/ui/notice/notice.component';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AppHeaderComponent, NoticeComponent, RouterLink, RouterOutlet],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent {
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);
  private signingOut = false;

  protected readonly messages = inject(ShellMessages);
  protected readonly suspension = computed(() => {
    const account = this.session.state();
    return account.status === 'suspended' ? (account.suspensionReason ?? '').replace(/\s+/g, ' ').trim() : null;
  });
  /** The address of the current page without query and fragment. */
  private path?: string;

  constructor() {
    this.router
      .events.pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (event instanceof NavigationEnd) {
          this.pageOpened(event.urlAfterRedirects.split(/[?#]/)[0]);
        }
      });
  }

  protected skipToContent(event: Event): void {
    // The base address would turn "#main" into "/#main" and leave the page.
    event.preventDefault();
    this.main().nativeElement.focus();
  }

  protected async signOut(): Promise<void> {
    if (this.signingOut) return;
    this.signingOut = true;
    try {
      await this.session.signOut();
      this.messages.announce('You are signed out.');
      const path = this.router.url.split(/[?#]/)[0];
      if ((path === '/account' || path === '/my-links' || path === '/my-proposals' || path.startsWith('/admin/')) && await this.router.navigateByUrl('/games')) return;
      this.main().nativeElement.focus({ preventScroll: true });
    } finally {
      this.signingOut = false;
    }
  }

  /** A new page takes the focus. The first load and a change of search or filters do not. */
  private pageOpened(path: string): void {
    if (this.path === path) return;
    this.messages.pageOpened();
    // Scrolling stays with the router, which restores the position on the way back.
    if (this.path !== undefined) this.main().nativeElement.focus({ preventScroll: true });
    this.path = path;
  }
}
