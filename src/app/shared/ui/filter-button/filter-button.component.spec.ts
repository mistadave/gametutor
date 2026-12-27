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

  /** A design token as the browser reports a colour, for example rgb(18, 16, 28). */
  function colour(token: string): string {
    const probe = document.body.appendChild(document.createElement('span'));
    probe.style.color = `var(${token})`;
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  }

  it('is a button that does not submit and says whether it is pressed', async () => {
    const { fixture, button } = await render();

    expect(button.getAttribute('type')).toBe('button');
    expect(button.getAttribute('aria-pressed')).toBe('false');

    fixture.componentInstance.pressed.set(true);
    fixture.detectChanges();

    expect(button.getAttribute('aria-pressed')).toBe('true');
  });

  it('shows the projected symbol and label and passes the native click on', async () => {
    const { fixture, button } = await render();

    button.click();

    expect(button.querySelector('.symbol')).not.toBeNull();
    expect(button.textContent).toContain('RPG');
    expect(fixture.componentInstance.clicks).toBe(1);
  });

  it('stands out with a shadow while it is not pressed', async () => {
    const { button } = await render();
    const style = getComputedStyle(button);

    expect(style.backgroundColor).toBe(colour('--color-surface'));
    expect(style.color).toBe(colour('--color-text'));
    expect(style.borderTopColor).toBe(colour('--color-border'));
    expect(style.borderTopWidth).toBe('2px');
    expect(style.borderTopLeftRadius).toBe('0px');
    expect(style.boxShadow).not.toBe('none');
    expect(style.transform).toBe('none');
    expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  });

  it('is filled with the accent and pushed in while it is pressed', async () => {
    const { button } = await render(true);
    const style = getComputedStyle(button);

    expect(style.backgroundColor).toBe(colour('--color-accent'));
    expect(style.color).toBe(colour('--color-on-accent'));
    expect(style.borderTopColor).toBe(colour('--color-accent'));
    expect(style.boxShadow).toBe('none');
    expect(style.transform).toBe('matrix(1, 0, 0, 1, 4, 4)');
  });
});
