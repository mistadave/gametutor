import { ChangeDetectionStrategy, Component, ElementRef, inject, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';

import { IconComponent } from './shared/ui/icon/icon.component';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, RouterLink, RouterOutlet],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent {
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');
  /** The address of the current page without query and fragment. */
  private path?: string;

  constructor() {
    inject(Router)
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

  /** A new page takes the focus. The first load and a change of search or filters do not. */
  private pageOpened(path: string): void {
    if (this.path !== undefined && this.path !== path) {
      // Scrolling stays with the router, which restores the position on the way back.
      this.main().nativeElement.focus({ preventScroll: true });
    }
    this.path = path;
  }
}
