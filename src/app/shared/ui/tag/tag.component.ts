import { ChangeDetectionStrategy, Component } from '@angular/core';

/** A small label. No border and no shadow, so that it does not look like a button. */
@Component({
  selector: 'app-tag',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content />',
  styles: `
    :host {
      display: inline-block;
      padding: var(--space-xs) var(--space-sm);
      background: var(--color-surface-raised);
      color: var(--color-text);
      font-size: var(--font-size-label);
      font-weight: 400;
      line-height: 1.5;
    }
  `,
})
export class TagComponent {}
