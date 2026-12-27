import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ButtonComponent } from './button.component';

@Component({
  imports: [ButtonComponent],
  template: `
    <button appButton type="button" class="plain" (click)="presses = presses + 1">Reload games</button>
    <button appButton type="button" class="secondary" variant="secondary">Clear filters</button>
    <button appButton type="button" class="switched" [variant]="variant()" [disabled]="disabled()">Go</button>
    <a appButton href="#games">Back to games</a>
  `,
})
class HostComponent {
  readonly variant = signal<'primary' | 'secondary'>('primary');
  readonly disabled = signal(false);
  presses = 0;
}

describe('ButtonComponent', () => {
  let fixture: ComponentFixture<HostComponent>;

  async function element(selector: string): Promise<HTMLElement> {
    fixture.detectChanges();
    await fixture.whenStable();
    return (fixture.nativeElement as HTMLElement).querySelector(selector) as HTMLElement;
  }

  /** A colour as the browser reports it, from the design token that names it. */
  function token(name: string): string {
    const probe = document.body.appendChild(document.createElement('span'));
    probe.style.color = `var(${name})`;
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
  });

  for (const [selector, label] of [['button.plain', 'Reload games'], ['a', 'Back to games']]) {
    it(`works on ${selector} and shows its content`, async () => {
      const button = await element(selector);

      expect(button.textContent?.trim()).toBe(label);
      expect(getComputedStyle(button).fontWeight).toBe('700');
      expect(getComputedStyle(button).textDecorationLine).toBe('none');
      expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    });
  }

  it('has the secondary look unless told otherwise', async () => {
    const plain = getComputedStyle(await element('button.plain'));
    const secondary = getComputedStyle(await element('button.secondary'));

    expect(plain.backgroundColor).toBe(token('--color-surface'));
    expect(plain.color).toBe(token('--color-text'));
    expect(secondary.backgroundColor).toBe(plain.backgroundColor);
    expect(secondary.color).toBe(plain.color);
  });

  it('switches between the primary and the secondary look', async () => {
    const button = await element('button.switched');

    expect(getComputedStyle(button).backgroundColor).toBe(token('--color-accent'));
    expect(getComputedStyle(button).color).toBe(token('--color-on-accent'));

    fixture.componentInstance.variant.set('secondary');
    await element('button.switched');

    expect(getComputedStyle(button).backgroundColor).toBe(token('--color-surface'));
    expect(getComputedStyle(button).color).toBe(token('--color-text'));
  });

  for (const variant of ['primary', 'secondary'] as const) {
    it(`loses its shadow and mutes its text when a ${variant} button is disabled`, async () => {
      fixture.componentInstance.variant.set(variant);
      fixture.componentInstance.disabled.set(true);
      const disabled = getComputedStyle(await element('button.switched'));
      const enabled = getComputedStyle(await element('button.plain'));

      expect(enabled.boxShadow).not.toBe('none');
      expect(disabled.boxShadow).toBe('none');
      expect(disabled.color).toBe(token('--color-text-muted'));
      expect(disabled.backgroundColor).toBe(token('--color-surface'));
    });
  }

  it('cannot be pressed while disabled', async () => {
    const button = await element('button.plain');
    button.click();
    button.setAttribute('disabled', '');
    button.click();

    expect(fixture.componentInstance.presses).toBe(1);
    expect(getComputedStyle(button).cursor).toBe('default');
  });
});
