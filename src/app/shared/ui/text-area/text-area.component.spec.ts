import { Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';

import { TextAreaComponent } from './text-area.component';

@Component({
  imports: [TextAreaComponent, FormField, FormRoot],
  template: `
    <form class="form" [formRoot]="form">
      <app-text-area label="Description" hint="Plain text only." [maxlength]="500" [formField]="form.text" />
      <app-text-area label="Server says" [error]="serverError()" />
      <button type="submit">Send</button>
    </form>
  `,
})
class HostComponent {
  readonly field = viewChild.required(TextAreaComponent);
  readonly serverError = signal('');
  readonly model = signal({ text: '' });
  readonly form = form(
    this.model,
    (path) => required(path.text, { message: 'Describe it.' }),
    { submission: { action: async () => undefined } },
  );
}

describe('TextAreaComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let element: HTMLElement;

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const box = (index = 0) => element.querySelectorAll<HTMLElement>('app-text-area')[index]!;
  const area = (index = 0) => box(index).querySelector('textarea')!;
  const errorText = (index = 0) => box(index).querySelector('.error')?.textContent?.trim();
  const described = (index = 0) =>
    (area(index).getAttribute('aria-describedby') ?? '')
      .split(' ')
      .filter(Boolean)
      .map((id) => element.querySelector(`#${id}`)?.textContent?.trim());

  beforeEach(async () => {
    fixture = TestBed.createComponent(HostComponent);
    element = fixture.nativeElement as HTMLElement;
    await settle();
  });

  it('connects its visible label with the field', () => {
    const label = box().querySelector('label')!;

    expect(label.textContent?.trim()).toBe('Description');
    expect(label.control).toBe(area());
    expect(area(1).id).not.toBe(area().id);
  });

  it('has 4 rows, the given maxlength and the hint', () => {
    expect(area().rows).toBe(4);
    expect(area().maxLength).toBe(500);
    expect(area(1).hasAttribute('maxlength')).toBeFalse();
    expect(described()).toEqual(['Plain text only.']);
  });

  it('takes the text into the form and shows a value set from outside', async () => {
    area().value = 'first\nsecond';
    area().dispatchEvent(new Event('input'));
    await settle();
    expect(fixture.componentInstance.model().text).toBe('first\nsecond');

    fixture.componentInstance.model.set({ text: '' });
    await settle();
    expect(area().value).toBe('');
  });

  it('shows the error of the form after a submit, names it and marks the field as required', async () => {
    expect(area().getAttribute('aria-required')).toBe('true');
    expect(area().required).toBeFalse();
    expect(errorText()).toBeUndefined();

    element.querySelector('button')!.click();
    await settle();

    expect(errorText()).toBe('Describe it.');
    expect(area().getAttribute('aria-invalid')).toBe('true');
    expect(described()).toEqual(['Plain text only.', 'Describe it.']);
  });

  it('shows an error from outside', async () => {
    fixture.componentInstance.serverError.set('Not this one.');
    await settle();

    expect(errorText(1)).toBe('Not this one.');
    expect(area(1).getAttribute('aria-invalid')).toBe('true');
    expect(area().hasAttribute('aria-invalid')).toBeFalse();
  });

  it('can be resized vertically only and looks like the input field', () => {
    const style = getComputedStyle(area());

    expect(style.resize).toBe('vertical');
    expect(style.borderTopWidth).toBe('2px');
    expect(style.borderTopLeftRadius).toBe('0px');
    expect(style.paddingLeft).toBe('8px');
    expect(area().getBoundingClientRect().width).toBe(box().getBoundingClientRect().width);
  });

  it('focuses the native field on focus()', () => {
    fixture.componentInstance.field().focus();

    expect(document.activeElement).toBe(area());
  });
});
