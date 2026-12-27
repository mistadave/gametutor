import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** Step 2 of joining. */
@Component({
  selector: 'app-join-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './join-form.component.html',
})
export class JoinFormComponent {
  readonly email = input.required<string>();
  readonly joined = output<void>();
  readonly linkDead = output<void>();
}
