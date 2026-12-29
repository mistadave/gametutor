import { Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';

import { SelectFieldComponent } from './select-field.component';

@Component({
  imports: [SelectFieldComponent, FormField, FormRoot],
  template: `
    <form class="form" [formRoot]="form">
      <app-select-field label="Type" placeholder="Choose a type" [options]="types" [formField]="form.type" />
      <app-select-field label="Server says" [options]="types" [error]="serverError()" />
      <button type="submit">Send</button>
    </form>
  `,
})
class HostComponent {
  readonly field = viewChild.required(SelectFieldComponent);
  readonly types = [
    { value: 'video', label: 'Video' },
    { value: 'wiki', label: 'Wiki' },
  ];
  readonly serverError = signal('');
  readonly model = signal({ type: 'wiki' });
  readonly form = form(
    this.model,
    (path) => required(path.type, { message: 'Choose a type.' }),
    { submission: { action: async () => undefined } },
  );
}

describe('SelectFieldComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let element: HTMLElement;

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const box = (index = 0) => element.querySelectorAll<HTMLElement>('app-select-field')[index]!;
  const select = (index = 0) => box(index).querySelector('select')!;
  const errorText = (index = 0) => box(index).querySelector('.error')?.textContent?.trim();

  async function choose(value: string): Promise<void> {
    select().value = value;
    select().dispatchEvent(new Event('change'));
    await settle();
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(HostComponent);
    element = fixture.nativeElement as HTMLElement;
    await settle();
  });

  it('connects its visible label with the field', () => {
    const label = box().querySelector('label')!;

    expect(label.textContent?.trim()).toBe('Type');
    expect(label.control).toBe(select());
    expect(select(1).id).not.toBe(select().id);
  });

  it('takes the choice into the form and shows a value set from outside', async () => {
    await choose('video');
    expect(fixture.componentInstance.model().type).toBe('video');

    fixture.componentInstance.model.set({ type: '' });
    await settle();
    expect(select().value).toBe('');
  });

  it('shows the error of the form after a submit, names it and marks the field as required', async () => {
    expect(select().getAttribute('aria-required')).toBe('true');
    await choose('');
    expect(errorText()).toBeUndefined();

    element.querySelector('button')!.click();
    await settle();

    expect(errorText()).toBe('Choose a type.');
    expect(select().getAttribute('aria-invalid')).toBe('true');
    expect(select().getAttribute('aria-describedby')).toBe(box().querySelector('.error')!.id);
  });
});
