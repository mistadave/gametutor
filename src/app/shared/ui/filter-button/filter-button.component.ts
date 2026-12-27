import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** The one button for filters that stays pressed. A symbol and the label are projected. */
@Component({
  selector: 'button[appFilterButton]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { type: 'button', '[attr.aria-pressed]': 'pressed()' },
  template: '<ng-content />',
  styleUrl: './filter-button.component.scss',
})
export class FilterButtonComponent {
  readonly pressed = input.required<boolean>();
}
