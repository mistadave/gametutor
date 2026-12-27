import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'button[appFilterButton]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content />',
})
export class FilterButtonComponent {
  readonly pressed = input.required<boolean>();
}
