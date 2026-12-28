import {
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  resource,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { SessionService } from '@core/session.service';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { LinkRowComponent } from '../../components/link-row/link-row.component';
import { LinksApi, problemOf } from '../../data/links.api';

/** The own links of all games, in every state of their read. */
@Component({
  selector: 'app-my-links-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, LinkRowComponent, RouterLink, StatusMessageComponent],
  templateUrl: './my-links-page.component.html',
  styleUrl: './my-links-page.component.scss',
})
export class MyLinksPageComponent {
  private readonly api = inject(LinksApi);
  private readonly session = inject(SessionService);
  /** Decides what the page says, never what it reads. */
  protected readonly account = this.session.state;
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  // Held by the page and by no service: own links and reasons must not outlive the page or a sign-out.
  protected readonly links = resource({
    loader: ({ abortSignal }) => this.api.myLinks(abortSignal),
  });

  constructor() {
    // The visitor reads a fixed text; what really went wrong is for the console.
    effect(() => {
      const error = this.links.error();
      if (!error) return;
      console.error(error);
      // Signed out: the gate around the page says so once the session knows.
      if (problemOf(error) === 'notAllowed') void this.session.refresh();
    });
  }

  protected reload(): void {
    // The pressed button disappears with the error box. The heading stays in every state.
    this.heading().nativeElement.focus({ preventScroll: true });
    this.links.reload();
  }
}
