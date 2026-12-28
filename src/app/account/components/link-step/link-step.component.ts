import { ChangeDetectionStrategy, Component, ElementRef, input, output, viewChild } from '@angular/core';

import { ButtonComponent } from '@shared/ui/button/button.component';

/** Step 1 behind a one-time link: the token is used only after this press. */
@Component({
  selector: 'app-link-step',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent],
  template: `
    <h1 #title tabindex="-1">{{ heading() }}</h1>
    <p>{{ text() }}</p>
    @if (failed()) {
      <p class="alert" role="alert">
        {{ tooMany()
          ? 'Too many attempts. Wait a few minutes and try again.'
          : 'The server is not responding. Check your connection and try again.' }}
      </p>
    }
    <button
      appButton
      variant="primary"
      type="button"
      [attr.aria-disabled]="pending() || null"
      (click)="press()"
    >
      {{ pending() ? 'Checking link…' : action() }}
    </button>
  `,
  styleUrl: './link-step.component.scss',
})
export class LinkStepComponent {
  readonly heading = input.required<string>();
  readonly text = input.required<string>();
  readonly action = input.required<string>();
  readonly pending = input<boolean>(false);
  readonly failed = input<boolean>(false);
  /** The failure was the limit of the server, not its silence. */
  readonly tooMany = input<boolean>(false);
  readonly accepted = output<void>();

  private readonly title = viewChild.required<ElementRef<HTMLHeadingElement>>('title');

  /** For pages that show this step in place of something else. */
  focusHeading(): void {
    this.title().nativeElement.focus();
  }

  protected press(): void {
    if (!this.pending()) {
      this.accepted.emit();
    }
  }
}
