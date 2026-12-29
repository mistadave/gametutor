import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { FilterButtonComponent } from './filter-button.component';

@Component({
  imports: [FilterButtonComponent],
  template: `
    <button appFilterButton [pressed]="pressed()" (click)="clicks = clicks + 1">
      <span class="symbol">o</span>
      RPG
    </button>
  `,
})
class HostComponent {
  readonly pressed = signal(false);
  clicks = 0;
}

describe('FilterButtonComponent', () => {
  async function render(pressed = false) {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.pressed.set(pressed);
    fixture.detectChanges();
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button') as HTMLButtonElement;
    // The looks are compared as they are at rest, not halfway through the movement.
    button.style.transition = 'none';
    return { fixture, button };
  }

  it('is a button that does not submit and says whether it is pressed', async () => {
    const { fixture, button } = await render();

    expect(button.getAttribute('type')).toBe('button');
    expect(button.getAttribute('aria-pressed')).toBe('false');

    fixture.componentInstance.pressed.set(true);
    fixture.detectChanges();

    expect(button.getAttribute('aria-pressed')).toBe('true');
  });
});
