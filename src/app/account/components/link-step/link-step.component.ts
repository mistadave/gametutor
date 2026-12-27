import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-link-step',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
})
export class LinkStepComponent {
  readonly heading = input.required<string>();
  readonly text = input.required<string>();
  readonly action = input.required<string>();
  readonly pending = input<boolean>(false);
  readonly failed = input<boolean>(false);
  readonly accepted = output<void>();
}
