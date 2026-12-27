import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { ICONS, IconName } from './icons';

/** A decorative pixel symbol. It always stands next to a text that says the same. */
@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      shape-rendering="crispEdges"
      focusable="false"
      [attr.width]="size()"
      [attr.height]="size()"
    >
      @for (path of paths(); track path) {
        <svg:path [attr.d]="path" />
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
    }
  `,
})
export class IconComponent {
  readonly name = input.required<IconName>();
  readonly size = input<24 | 48>(24);

  protected readonly paths = computed(() => ICONS[this.name()]);
}
