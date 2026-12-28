import { TestBed } from '@angular/core/testing';

import { LinkStepComponent } from './link-step.component';

describe('LinkStepComponent', () => {
  function setup(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(LinkStepComponent);
    for (const [name, value] of Object.entries({ heading: 'Head', text: 'Words', action: 'Go', ...inputs })) {
      fixture.componentRef.setInput(name, value);
    }
    let accepted = 0;
    fixture.componentInstance.accepted.subscribe(() => accepted++);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    return { element, button: () => element.querySelector('button')!, count: () => accepted };
  }

  it('shows heading, text and the primary button, and reports a press', () => {
    const { element, button, count } = setup();

    expect(element.querySelector('h1')!.textContent).toBe('Head');
    expect(element.textContent).toContain('Words');
    expect(button().textContent!.trim()).toBe('Go');
    expect(button().classList).toContain('primary');
    expect(element.querySelector('[role="alert"]')).toBeNull();
    button().click();
    expect(count()).toBe(1);
  });

  it('shows the pending label and ignores a press while checking', () => {
    const { button, count } = setup({ pending: true });

    expect(button().textContent!.trim()).toBe('Checking link…');
    expect(button().getAttribute('aria-disabled')).toBe('true');
    button().click();
    expect(count()).toBe(0);
  });

  it('asks to wait after too many attempts', () => {
    const { element } = setup({ failed: true, tooMany: true });

    expect(element.querySelector('[role="alert"]')!.textContent!.trim()).toBe(
      'Too many attempts. Wait a few minutes and try again.',
    );
  });

  it('shows the failure above the button, which keeps its label', () => {
    const { element, button } = setup({ failed: true });

    const alert = element.querySelector('[role="alert"]')!;
    expect(alert.textContent).toContain('The server is not responding. Check your connection and try again.');
    expect(alert.compareDocumentPosition(button()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(button().textContent!.trim()).toBe('Go');
  });
});
