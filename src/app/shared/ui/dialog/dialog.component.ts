import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';

let lastId = 0;

/**
 * The one dialog. Text and actions are projected; `autofocus` marks what gets the focus.
 *
 * It must stay in the page while closed, or the browser cannot give the focus back: put an `@if`
 * around its content, not around the dialog. Escape closes it, a click on the backdrop does not.
 * `closed` reports every close, also one that `open` asked for.
 */
@Component({
  selector: 'app-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dialog [attr.aria-labelledby]="id" (close)="closed.emit()">
      <h2 [id]="id">{{ heading() }}</h2>
      <ng-content />
    </dialog>
  `,
  styleUrl: './dialog.component.scss',
})
export class DialogComponent {
  readonly heading = input.required<string>();
  readonly open = input<boolean>(false);
  readonly closed = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly id = `app-dialog-${++lastId}`;

  constructor() {
    // After rendering, so that the content is there when the browser looks for the focus.
    afterRenderEffect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.open() === dialog.open) return;
      if (this.open()) dialog.showModal();
      else dialog.close();
    });
  }
}
