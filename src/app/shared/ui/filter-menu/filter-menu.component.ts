import { ChangeDetectionStrategy, Component, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';

import { FilterGroupComponent } from '@shared/ui/filter-group/filter-group.component';
import type { IconName } from '@shared/ui/icon/icons';

let lastId = 0;

/**
 * A button that opens a panel with a filter group. Its owner keeps the selection.
 *
 * The panel stays open for several choices. It opens below the nearest positioned element around
 * the menu, at its end: give the bar that holds the menus `position: relative`.
 */
@Component({
  selector: 'app-filter-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FilterGroupComponent],
  host: {
    // Focusable, so that a click on an empty spot of the panel does not count as leaving it.
    tabindex: '-1',
    '(keydown.escape)': 'escape()',
    '(focusout)': 'left($event.relatedTarget)',
    '(document:pointerdown)': 'left($event.target)',
  },
  template: `
    <button
      #toggle
      type="button"
      [class.chosen]="selected().length"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="id"
      (click)="open.set(!open())"
    >
      {{ label() }}{{ selected().length ? ' (' + selected().length + ')' : '' }}
    </button>
    <div class="panel" [id]="id" [hidden]="!open()">
      <app-filter-group
        [label]="label()"
        [hideLabel]="true"
        [options]="options()"
        [selected]="selected()"
        (toggled)="toggled.emit($event)"
      />
    </div>
  `,
  styleUrl: './filter-menu.component.scss',
})
export class FilterMenuComponent {
  readonly label = input.required<string>();
  readonly options = input.required<readonly { value: string; label: string; icon?: IconName }[]>();
  readonly selected = input.required<readonly string[]>();
  /** The value of the pressed filter button. */
  readonly toggled = output<string>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly toggle = viewChild.required<ElementRef<HTMLButtonElement>>('toggle');

  protected readonly id = `app-filter-menu-${++lastId}`;
  protected readonly open = signal(false);

  protected escape(): void {
    if (!this.open()) return;
    this.open.set(false);
    this.toggle().nativeElement.focus({ preventScroll: true });
  }

  /** Closes when the focus or a click goes elsewhere. Without a target the window lost the focus. */
  protected left(target: EventTarget | null): void {
    if (target && !this.host.contains(target as Node)) this.open.set(false);
  }
}
