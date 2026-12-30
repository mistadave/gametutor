import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { FilterButtonComponent } from '@shared/ui/filter-button/filter-button.component';
import { IconComponent } from '@shared/ui/icon/icon.component';
import type { IconName } from '@shared/ui/icon/icons';

let lastId = 0;

/** A labelled row of filter buttons. Its owner keeps the selection. */
@Component({
  selector: 'app-filter-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FilterButtonComponent, IconComponent],
  host: { role: 'group', '[attr.aria-labelledby]': 'labelId' },
  template: `
    <span class="label" [class.visually-hidden]="hideLabel()" [id]="labelId">{{ label() }}</span>
    <div class="buttons">
      @for (option of options(); track option.value) {
        <button
          appFilterButton
          [pressed]="selected().includes(option.value)"
          (click)="toggled.emit(option.value)"
        >
          @if (option.icon) {
            <app-icon [name]="option.icon" />
          }
          {{ option.label }}
        </button>
      }
    </div>
  `,
  styles: `
    @use 'mixins' as *;

    :host {
      display: flex;
      flex-direction: column;
      gap: var(--space-sm);
    }

    .label {
      font-size: var(--font-size-label);
      font-weight: 700;
    }

    .buttons {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-sm);
    }

    // Narrow screens have no room for the symbols.
    app-icon {
      display: none;

      @include wide {
        display: inline-flex;
      }
    }
  `,
})
export class FilterGroupComponent {
  readonly label = input.required<string>();
  /** Where the page names the group already: only screen readers get the label. */
  readonly hideLabel = input<boolean>(false);
  readonly options = input.required<readonly { value: string; label: string; icon?: IconName }[]>();
  readonly selected = input.required<readonly string[]>();
  /** The value of the pressed button. */
  readonly toggled = output<string>();

  protected readonly labelId = `app-filter-group-${++lastId}`;
}
