import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { IconName } from './icons';

@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
})
export class IconComponent {
  readonly name = input.required<IconName>();
  readonly size = input<24 | 48>(24);
}
