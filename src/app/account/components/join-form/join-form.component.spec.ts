import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AccountApi } from '../../data/account.api';
import { FakeAccountApi } from '../../data/account.testing';
import { JoinFormComponent } from './join-form.component';

describe('JoinFormComponent', () => {
  let fixture: ComponentFixture<JoinFormComponent>;
  let element: HTMLElement;
  let fake: FakeAccountApi;
  let joined: number;
  let dead: number;

  beforeEach(() => {
    fake = new FakeAccountApi();
    TestBed.configureTestingModule({ providers: [{ provide: AccountApi, useValue: fake }] });
    fixture = TestBed.createComponent(JoinFormComponent);
    element = fixture.nativeElement;
    document.body.appendChild(element);
    fixture.componentRef.setInput('email', 'kim@example.com');
    joined = dead = 0;
    fixture.componentInstance.joined.subscribe(() => joined++);
    fixture.componentInstance.linkDead.subscribe(() => dead++);
    fixture.detectChanges();
  });

  afterEach(() => element.remove());

  const field = (label: string) =>
    [...element.querySelectorAll('label')].find((l) => l.textContent!.trim() === label)!
      .control as HTMLInputElement;
  const button = () => element.querySelector<HTMLButtonElement>('button[type="submit"]')!;

  async function settle() {
    await new Promise((done) => setTimeout(done));
    fixture.detectChanges();
  }

  function type(label: string, value: string) {
    const input = field(label);
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  async function submit() {
    button().click();
    await settle();
  }

  async function fillAndSubmit(name = 'Kim') {
    type('Pseudonym', name);
    type('Password', 'a long password');
    field('I accept the user guidelines').click();
    await submit();
  }

  it('shows three errors for an empty form, focuses the pseudonym and sends nothing', async () => {
    await submit();

    expect([...element.querySelectorAll('.error')].map((e) => e.textContent!.trim())).toEqual([
      'Enter a pseudonym.',
      'Enter your password.',
      'Accept the user guidelines to join.',
    ]);
    expect(document.activeElement).toBe(field('Pseudonym'));
    expect(fake.calls).toEqual([]);
  });

  it('saves the password, then joins, and reports it once', async () => {
    await fillAndSubmit();

    expect(fake.calls).toEqual([
      ['setPassword', 'a long password'],
      ['joinPortal', 'Kim'],
    ]);
    expect(joined).toBe(1);
  });

  it('puts a taken name at its field and succeeds with another one', async () => {
    fake.fail('joinPortal', 'nameTaken');
    await fillAndSubmit();

    expect(element.textContent).toContain('That pseudonym is taken or too close to another one.');
    expect(document.activeElement).toBe(field('Pseudonym'));
    expect(field('Password').value).toBe('a long password');
    expect(field('I accept the user guidelines').checked).toBeTrue();

    fake.answer();
    type('Pseudonym', 'Robin');
    await submit();

    expect(fake.calls.slice(2)).toEqual([
      ['setPassword', 'a long password'],
      ['joinPortal', 'Robin'],
    ]);
    expect(joined).toBe(1);
  });

  it('shows a silent server above the button and allows a second press', async () => {
    fake.fail('setPassword', 'unreachable');
    await fillAndSubmit();

    const alert = element.querySelector('[role="alert"]')!;
    expect(alert.textContent).toContain("That didn't work. The server is not responding.");

    fake.answer();
    await submit();

    expect(joined).toBe(1);
    expect(element.querySelector('[role="alert"]')).toBeNull();
  });

  it('reports a link that died while saving', async () => {
    fake.fail('joinPortal', 'linkDead');
    await fillAndSubmit();

    expect(dead).toBe(1);
    expect(joined).toBe(0);
  });
});
