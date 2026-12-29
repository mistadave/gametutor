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
});
