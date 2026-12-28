import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  linkedSignal,
  output,
  viewChild,
} from '@angular/core';

import { ButtonComponent } from '@shared/ui/button/button.component';
import { DialogComponent } from '@shared/ui/dialog/dialog.component';
import { InputFieldComponent } from '@shared/ui/input-field/input-field.component';
import { NoticeComponent } from '@shared/ui/notice/notice.component';

export interface ShownLink {
  /** Who it is for: the email address of an invite, the pseudonym of a member. */
  name: string;
  url: string;
  /** A joined account gets a recovery link, one that has not joined an invite. */
  joined: boolean;
  earlier: boolean;
}

/** Shows a link once and copies it. It keeps nothing: without `link` there is no trace of it. */
@Component({
  selector: 'app-link-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, DialogComponent, InputFieldComponent, NoticeComponent],
  templateUrl: './link-dialog.component.html',
})
export class LinkDialogComponent {
  readonly link = input<ShownLink | null>(null);
  /** The dialog is closed: forget the link. */
  readonly closed = output<void>();

  private readonly field = viewChild<unknown, ElementRef<HTMLElement>>('field', { read: ElementRef });

  protected readonly open = linkedSignal(() => this.link() !== null);
  protected readonly heading = computed(() => {
    const link = this.link();
    return link ? `${link.joined ? 'Recovery' : 'Invite'} link for ${link.name}` : '';
  });
  // Both start over with the next link. Not `source: this.link`: that would hold on to the link.
  protected readonly copied = linkedSignal(() => (this.link(), false));
  protected readonly failed = linkedSignal(() => (this.link(), false));

  protected async copy(url: string): Promise<void> {
    try {
      // Over plain http on another computer there is no clipboard, which throws as well.
      await navigator.clipboard.writeText(url);
      this.copied.set(true);
      this.failed.set(false);
    } catch {
      this.copied.set(false);
      this.failed.set(true);
      const input = this.field()?.nativeElement.querySelector('input');
      input?.focus();
      input?.select();
    }
  }

  protected selectAll(event: Event): void {
    // A click on the label arrives here too.
    if (event.target instanceof HTMLInputElement) event.target.select();
  }
}
