import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-notice',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
})
export class NoticeComponent {
  readonly kind = input.required<'info' | 'alert'>();
  readonly heading = input<string>('');
}
