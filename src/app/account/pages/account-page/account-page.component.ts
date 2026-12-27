import { ChangeDetectionStrategy, Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SessionService } from '@core/session.service';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { InputFieldComponent } from '@shared/ui/input-field/input-field.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';

@Component({
  selector: 'app-account-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, InputFieldComponent, RouterLink, StatusMessageComponent],
  templateUrl: './account-page.component.html',
  styleUrl: './account-page.component.scss',
})
export class AccountPageComponent {
  private readonly session = inject(SessionService);
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');
  protected readonly state = this.session.state;
  protected readonly loading = signal(true);

  constructor() {
    void this.load();
  }

  protected reload(): void {
    this.heading().nativeElement.focus({ preventScroll: true });
    void this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    await this.session.refresh();
    this.loading.set(false);
  }
}
