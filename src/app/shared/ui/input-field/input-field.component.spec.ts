import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { InputFieldComponent } from './input-field.component';

@Component({
  imports: [InputFieldComponent],
  template: `
    <app-input-field label="Search games" type="search" placeholder="Game name" [value]="text" (valueChange)="heard.push($event)">
      <span class="symbol">o</span>
    </app-input-field>
    <app-input-field label="Plain" />
  `,
})
class HostComponent {
  text = 'zelda';
  readonly heard: string[] = [];
}

describe('InputFieldComponent', () => {
  async function render() {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const [search, plain] = [...element.querySelectorAll('app-input-field')] as HTMLElement[];
    return { fixture, search, plain };
  }

  const field = (element: HTMLElement) => element.querySelector('input') as HTMLInputElement;

  it('connects its visible label with the field', async () => {
    const { search, plain } = await render();
    const label = search.querySelector('label');

    expect(label?.textContent?.trim()).toBe('Search games');
    expect(label?.control).toBe(field(search));
    expect(getComputedStyle(label!).display).not.toBe('none');
    expect(field(plain).id).not.toBe(field(search).id);
  });

  it('shows type, value and placeholder', async () => {
    const { search, plain } = await render();

    expect(field(search).type).toBe('search');
    expect(field(search).value).toBe('zelda');
    expect(field(search).placeholder).toBe('Game name');
    expect(field(plain).type).toBe('text');
    expect(field(plain).value).toBe('');
    expect(field(plain).hasAttribute('placeholder')).toBeFalse();
  });

  it('sends the text as typed on every input', async () => {
    const { fixture, search } = await render();
    for (const text of ['a', 'age of ']) {
      field(search).value = text;
      field(search).dispatchEvent(new Event('input'));
    }

    expect(fixture.componentInstance.heard).toEqual(['a', 'age of ']);
  });

  it('is as high as a control, with the border of the design and no rounded corners', async () => {
    const { search } = await render();
    const style = getComputedStyle(field(search));

    expect(field(search).getBoundingClientRect().height).toBe(44);
    expect(style.borderTopWidth).toBe('2px');
    expect(style.borderTopStyle).toBe('solid');
    expect(style.borderTopLeftRadius).toBe('0px');
  });

  it('puts a projected symbol into the field, in front of the text', async () => {
    const { search, plain } = await render();
    const symbol = search.querySelector('.symbol')!.getBoundingClientRect();
    const box = field(search).getBoundingClientRect();
    const textStart = box.left + parseFloat(getComputedStyle(field(search)).paddingLeft);

    expect(symbol.left).toBeGreaterThan(box.left);
    expect(symbol.right).toBeLessThan(textStart);
    expect(symbol.top).toBeGreaterThan(box.top);
    expect(symbol.bottom).toBeLessThan(box.bottom);
    expect(getComputedStyle(field(plain)).paddingLeft).toBe('8px');
  });
});
