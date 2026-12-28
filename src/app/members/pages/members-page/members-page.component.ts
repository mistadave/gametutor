import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

@Component({
  selector: 'app-members-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<dialog></dialog>',
})
export class MembersPageComponent {
  protected readonly shown = signal<unknown>(null);
}
