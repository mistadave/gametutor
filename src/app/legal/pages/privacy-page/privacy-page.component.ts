import { ChangeDetectionStrategy, Component, computed, inject, resource } from '@angular/core';

import { AppConfig, AppConfigService } from '@core/app-config';
import { NoticeComponent } from '@shared/ui/notice/notice.component';

/**
 * What the portal stores, in plain words. It needs no backend: only the contact comes from the
 * settings. The text has to match what is built, so change it together with what is stored.
 */
@Component({
  selector: 'app-privacy-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NoticeComponent],
  host: { class: 'prose' },
  templateUrl: './privacy-page.component.html',
})
export class PrivacyPageComponent {
  private readonly config = inject(AppConfigService);

  private readonly settings = resource({
    loader: ({ abortSignal }) =>
      this.config
        .load(AbortSignal.any([abortSignal, AbortSignal.timeout(10_000)]))
        .catch((error: unknown): Partial<AppConfig> => {
          console.error(error);
          return {};
        }),
  });

  /** Undefined while the setting loads, empty if there is none. */
  protected readonly contact = computed(() => {
    if (!this.settings.hasValue()) {
      return undefined;
    }
    // The file is written by hand on a web host, so the value may be anything.
    const contact: unknown = this.settings.value().privacyContact;
    return typeof contact === 'string' ? contact.trim() : '';
  });
}
