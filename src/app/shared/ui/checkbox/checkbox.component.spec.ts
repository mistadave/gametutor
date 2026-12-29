import { Component, signal, viewChildren } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';

import { CheckboxComponent } from './checkbox.component';

@Component({
  imports: [CheckboxComponent, FormField, FormRoot],
  template: `
    <form [formRoot]="form">
      <app-checkbox label="I accept the user guidelines" [formField]="form.accepted" />
      <app-checkbox label="Show password" [(checked)]="revealed" />
      <button type="submit">Join</button>
    </form>
  `,
})
class HostComponent {
  readonly boxes = viewChildren(CheckboxComponent);
  readonly revealed = signal(false);
  readonly model = signal({ accepted: false });
  readonly form = form(
    this.model,
    (path) => {
      required(path.accepted, { message: 'Accept the user guidelines to join.' });
    },
    { submission: { action: async () => {} } },
  );
}

describe('CheckboxComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let element: HTMLElement;

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const host = (index: number) => element.querySelectorAll<HTMLElement>('app-checkbox')[index]!;
  const native = (index: number) => host(index).querySelector('input') as HTMLInputElement;
  const label = (index: number) => host(index).querySelector('label') as HTMLLabelElement;
  const errorText = (index: number) => host(index).querySelector('.error')?.textContent?.trim();

  async function submit(): Promise<void> {
    element.querySelector('button')!.click();
    await settle();
  }

  /** A colour as the browser reports it, from the design token that names it. */
  function token(name: string): string {
    const probe = document.body.appendChild(document.createElement('span'));
    probe.style.color = `var(${name})`;
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(HostComponent);
    element = fixture.nativeElement as HTMLElement;
    await settle();
  });

  it('is a native checkbox with its label, not ticked by itself', async () => {
    await submit();

    expect(native(0)?.type).toBe('checkbox');
    expect(native(0)?.checked).toBeFalse();
    expect(label(0)?.control).toBe(native(0));
    expect(label(0)?.textContent?.trim()).toBe('I accept the user guidelines');
    expect(native(1)?.id).not.toBe(native(0)?.id);
    expect(fixture.componentInstance.model().accepted).toBeFalse();
  });

  it('shows its error below after a submit, linked, and drops it once ticked', async () => {
    expect(errorText(0)).toBeUndefined();
    expect(native(0).hasAttribute('aria-invalid')).toBeFalse();
    expect(native(0).getAttribute('aria-required')).toBe('true');
    expect(native(0).required).toBeFalse();

    await submit();

    expect(errorText(0)).toBe('Accept the user guidelines to join.');
    expect(native(0).getAttribute('aria-invalid')).toBe('true');
    const id = native(0).getAttribute('aria-describedby')!;
    expect(element.querySelector(`#${id}`)?.textContent?.trim()).toBe('Accept the user guidelines to join.');
    expect(getComputedStyle(native(0)).borderTopColor).toBe(token('--color-danger'));
    expect(host(0).querySelector('.error')!.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      label(0).getBoundingClientRect().bottom,
    );

    native(0).click();
    await settle();

    expect(errorText(0)).toBeUndefined();
    expect(native(0).hasAttribute('aria-invalid')).toBeFalse();
    expect(native(0).hasAttribute('aria-describedby')).toBeFalse();
  });
});
