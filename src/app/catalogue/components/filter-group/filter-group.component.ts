import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import type { IconName } from '@shared/ui/icon/icons';

@Component({
  selector: 'app-filter-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
})
export class FilterGroupComponent {
  readonly label = input.required<string>();
  readonly options = input.required<readonly { value: string; label: string; icon?: IconName }[]>();
  readonly selected = input.required<readonly string[]>();
  readonly toggled = output<string>();
}
