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
    <button appButton type="button" class="danger" variant="danger">Remove invite</button>
    <a appButton href="#games" class="current" aria-current="page">Members</a>
  `,
})
class HostComponent {
  readonly variant = signal<'primary' | 'secondary' | 'danger'>('primary');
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

  it('has the danger border and danger text when dangerous', async () => {
    const danger = getComputedStyle(await element('button.danger'));

    expect(danger.borderTopColor).toBe(token('--color-danger'));
    expect(danger.color).toBe(token('--color-danger'));
    expect(danger.backgroundColor).toBe(token('--color-surface'));
  });

  for (const variant of ['primary', 'secondary', 'danger'] as const) {
    for (const attribute of ['aria-disabled', 'disabled']) {
      it(`looks disabled when a ${variant} button has ${attribute}`, async () => {
        const button = await element('button.switched');
        fixture.componentInstance.variant.set(variant);
        button.setAttribute(attribute, 'true');
        const style = getComputedStyle(await element('button.switched'));

        expect(style.boxShadow).toBe('none');
        expect(style.color).toBe(token('--color-text-muted'));
        expect(style.borderTopColor).toBe(token('--color-border'));
        expect(style.backgroundColor).toBe(token('--color-surface'));
        expect(style.cursor).toBe('default');
      });
    }
  }

  it('stays focusable with aria-disabled', async () => {
    const button = await element('button.plain');
    button.setAttribute('aria-disabled', 'true');
    button.focus();

    expect(document.activeElement).toBe(button);
    expect(getComputedStyle(button).color).toBe(token('--color-text-muted'));
  });

  it('marks the current page with the accent border, pushed in', async () => {
    const current = getComputedStyle(await element('a.current'));
    const other = getComputedStyle(await element('a[appButton]:not(.current)'));

    expect(current.borderTopColor).toBe(token('--color-accent'));
    expect(current.boxShadow).toBe('none');
    expect(current.transform).not.toBe('none');
    expect(current.backgroundColor).toBe(token('--color-surface'));
    expect(other.transform).toBe('none');
    expect(other.borderTopColor).toBe(token('--color-border'));
  });
});
