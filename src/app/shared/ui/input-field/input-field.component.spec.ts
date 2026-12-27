import { Component, signal, viewChildren } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { form, FormField, FormRoot, readonly, required, validate } from '@angular/forms/signals';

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

@Component({
  imports: [InputFieldComponent, FormField, FormRoot],
  template: `
    <form class="form" [formRoot]="form">
      <app-input-field
        label="Email"
        type="email"
        autocomplete="username"
        hint="We never show it."
        [formField]="form.email"
      />
      <app-input-field label="Password" [type]="revealed() ? 'text' : 'password'" [formField]="form.password" />
      <app-input-field label="Pseudonym" [plain]="true" [maxlength]="24" [formField]="form.pseudonym" />
      <app-input-field label="Invite for" [formField]="form.invited" />
      <app-input-field label="Server says" [error]="serverError()" />
      <button type="submit">Send</button>
    </form>
  `,
})
class FormHostComponent {
  readonly fields = viewChildren(InputFieldComponent);
  readonly revealed = signal(false);
  readonly serverError = signal('');
  readonly model = signal({ email: '', password: '', pseudonym: '', invited: 'friend@example.com' });
  sent = 0;
  readonly form = form(
    this.model,
    (path) => {
      required(path.email, { message: 'Enter your email address.' });
      validate(path.email, ({ value }) =>
        value() && !value().includes('@') ? { kind: 'address', message: 'Enter the whole address.' } : undefined,
      );
      required(path.password, { message: 'Enter a password.' });
      readonly(path.invited);
    },
    {
      submission: {
        action: async () => {
          this.sent++;
        },
        onInvalid: (field) => field().errorSummary()[0]?.fieldTree().focusBoundControl(),
      },
    },
  );
}

describe('InputFieldComponent in a form', () => {
  let fixture: ComponentFixture<FormHostComponent>;
  let element: HTMLElement;

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const box = (index: number) => element.querySelectorAll<HTMLElement>('app-input-field')[index]!;
  const field = (index: number) => box(index).querySelector('input') as HTMLInputElement;
  const errorText = (index: number) => box(index).querySelector('.error')?.textContent?.trim();
  const described = (index: number) =>
    (field(index).getAttribute('aria-describedby') ?? '')
      .split(' ')
      .filter(Boolean)
      .map((id) => element.querySelector(`#${id}`)?.textContent?.trim());

  async function submit(): Promise<void> {
    element.querySelector('button')!.click();
    await settle();
  }

  async function type(index: number, text: string): Promise<void> {
    field(index).value = text;
    field(index).dispatchEvent(new Event('input'));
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
    fixture = TestBed.createComponent(FormHostComponent);
    element = fixture.nativeElement as HTMLElement;
    await settle();
  });

  it('shows no error before a submit, also not after leaving the field', async () => {
    field(0).focus();
    await type(0, 'friend');
    field(0).blur();
    await settle();

    expect(element.querySelector('.error')).toBeNull();
    expect(element.querySelector('[aria-invalid]')).toBeNull();
    expect(described(0)).toEqual(['We never show it.']);
    expect(field(1).hasAttribute('aria-describedby')).toBeFalse();
  });

  it('shows the message after a submit, names it and focuses the first invalid field', async () => {
    await submit();

    expect(errorText(0)).toBe('Enter your email address.');
    expect(errorText(1)).toBe('Enter a password.');
    expect(field(0).getAttribute('aria-invalid')).toBe('true');
    expect(described(0)).toEqual(['We never show it.', 'Enter your email address.']);
    expect(getComputedStyle(field(0)).borderTopColor).toBe(token('--color-danger'));
    expect(getComputedStyle(field(2)).borderTopColor).toBe(token('--color-border'));
    expect(document.activeElement).toBe(field(0));
    expect(fixture.componentInstance.sent).toBe(0);
  });

  it('checks again while typing and drops the error as soon as the value is right', async () => {
    await submit();
    await type(0, 'friend');
    expect(errorText(0)).toBe('Enter the whole address.');

    await type(0, 'friend@example.com');
    expect(errorText(0)).toBeUndefined();
    expect(field(0).hasAttribute('aria-invalid')).toBeFalse();
    expect(described(0)).toEqual(['We never show it.']);
    expect(getComputedStyle(field(0)).borderTopColor).not.toBe(token('--color-danger'));
  });

  it('submits a valid form', async () => {
    await type(0, 'friend@example.com');
    await type(1, 'long enough');
    await submit();

    expect(fixture.componentInstance.sent).toBe(1);
    expect(element.querySelector('.error')).toBeNull();
  });

  it('marks a required field for screen readers, without a native bubble', () => {
    expect(field(0).getAttribute('aria-required')).toBe('true');
    expect(field(0).required).toBeFalse();
    expect(field(2).hasAttribute('aria-required')).toBeFalse();
    expect(element.querySelector('form')!.noValidate).toBeTrue();
  });

  it('hands name, autocomplete and maxlength to the field', () => {
    expect(field(0).getAttribute('autocomplete')).toBe('username');
    expect(field(0).name).toContain('email');
    expect(field(2).maxLength).toBe(24);
    expect(field(1).hasAttribute('autocomplete')).toBeFalse();
    expect(field(1).hasAttribute('maxlength')).toBeFalse();
  });

  it('turns off capitals and spelling marks for plain text only', () => {
    expect(field(2).getAttribute('autocapitalize')).toBe('none');
    expect(field(2).getAttribute('spellcheck')).toBe('false');
    expect(field(1).hasAttribute('autocapitalize')).toBeFalse();
    expect(field(1).hasAttribute('spellcheck')).toBeFalse();
  });

  it('lets a read-only field be focused and selected, in muted text on the page colour', () => {
    field(3).focus();
    field(3).select();

    expect(field(3).readOnly).toBeTrue();
    expect(document.activeElement).toBe(field(3));
    expect(field(3).selectionEnd! - field(3).selectionStart!).toBe('friend@example.com'.length);
    expect(getComputedStyle(field(3)).color).toBe(token('--color-text-muted'));
    expect(getComputedStyle(field(3)).backgroundColor).toBe(token('--color-bg'));
    expect(field(0).readOnly).toBeFalse();
  });

  it('focuses the native field on focus()', () => {
    fixture.componentInstance.fields()[2]!.focus();

    expect(document.activeElement).toBe(field(2));
  });

  it('keeps the value when a password is shown', async () => {
    expect(field(1).type).toBe('password');
    await type(1, 'long enough');

    fixture.componentInstance.revealed.set(true);
    await settle();

    expect(field(1).type).toBe('text');
    expect(field(1).value).toBe('long enough');
    expect(fixture.componentInstance.model().password).toBe('long enough');
  });

  it('shows an error from outside, with markup as plain text', async () => {
    fixture.componentInstance.serverError.set('<img src="x">');
    await settle();

    expect(box(4).querySelector('img')).toBeNull();
    expect(errorText(4)).toBe('<img src="x">');
    expect(field(4).getAttribute('aria-invalid')).toBe('true');
    expect(described(4)).toEqual(['<img src="x">']);
  });

  it('keeps long input inside the field and wraps a long error', async () => {
    element.style.width = '200px';
    element.style.display = 'block';
    element.querySelector('form')!.style.maxWidth = '200px';
    await type(4, 'a'.repeat(200));
    fixture.componentInstance.serverError.set('b'.repeat(200));
    await settle();

    const error = box(4).querySelector<HTMLElement>('.error')!;
    expect(field(4).getBoundingClientRect().width).toBeLessThanOrEqual(200);
    expect(field(4).getBoundingClientRect().height).toBe(44);
    expect(error.scrollWidth).toBeLessThanOrEqual(200);
    expect(error.getBoundingClientRect().height).toBeGreaterThan(30);
  });

  it('stacks in the shared form column, with the button at its start', () => {
    const column = element.querySelector('form')!;
    const style = getComputedStyle(column);
    const button = column.querySelector('button')!;

    expect(style.flexDirection).toBe('column');
    expect(style.rowGap).toBe('16px');
    expect(style.maxWidth).toBe('384px');
    expect(getComputedStyle(button).alignSelf).toBe('flex-start');
  });
});
