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

  it('cannot be pressed while disabled', async () => {
    const button = await element('button.plain');
    button.click();
    button.setAttribute('disabled', '');
    button.click();

    expect(fixture.componentInstance.presses).toBe(1);
    expect(getComputedStyle(button).cursor).toBe('default');
  });
});
