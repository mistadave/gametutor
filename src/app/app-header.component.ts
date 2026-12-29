import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import { IsActiveMatchOptions, RouterLink, RouterLinkActive } from '@angular/router';

import { SessionService } from './core/session.service';
import { ButtonComponent } from './shared/ui/button/button.component';
import { IconComponent } from './shared/ui/icon/icon.component';

@Component({
  selector: 'app-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, IconComponent, RouterLink, RouterLinkActive],
  templateUrl: './app-header.component.html',
  styleUrl: './app-header.component.scss',
})
export class AppHeaderComponent {
  readonly signedOut = output<void>();
  protected readonly session = inject(SessionService).state;
  protected readonly pageMatch: IsActiveMatchOptions = {
    paths: 'exact', queryParams: 'ignored', fragment: 'ignored', matrixParams: 'ignored',
  };
}
