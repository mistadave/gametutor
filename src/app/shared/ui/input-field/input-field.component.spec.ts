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

  it('keeps the value when a password is shown', async () => {
    expect(field(1).type).toBe('password');
    await type(1, 'long enough');

    fixture.componentInstance.revealed.set(true);
    await settle();

    expect(field(1).type).toBe('text');
    expect(field(1).value).toBe('long enough');
    expect(fixture.componentInstance.model().password).toBe('long enough');
  });
});
