import { ChangeDetectionStrategy, Component, computed, inject, input, resource } from '@angular/core';

import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { LinksApi } from '../../data/links.api';
import { LinkRowComponent } from '../link-row/link-row.component';

/** The section "Tutorials" on the page of a game, in every state of its links. */
@Component({
  selector: 'app-tutorials-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LinkRowComponent, StatusMessageComponent],
  templateUrl: './tutorials-section.component.html',
  styleUrl: './tutorials-section.component.scss',
})
export class TutorialsSectionComponent {
  private readonly api = inject(LinksApi);

  readonly slug = input.required<string>();
  readonly gameName = input.required<string>();

  protected readonly links = resource({
    params: () => this.slug(),
    loader: ({ params, abortSignal }) => this.api.gameLinks(params, abortSignal),
  });

  protected readonly visible = computed(() =>
    this.links.hasValue() ? this.links.value().filter((link) => link.removedAt === null) : [],
  );
}
