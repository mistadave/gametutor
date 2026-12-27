import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { TagComponent } from './tag.component';

@Component({
  imports: [TagComponent],
  template: '<app-tag>PlayStation</app-tag>',
})
class HostComponent {}

describe('TagComponent', () => {
  function render(): HTMLElement {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector('app-tag') as HTMLElement;
  }

  /** A colour as the browser reports it, from the design token that names it. */
  function token(name: string): string {
    const probe = document.body.appendChild(document.createElement('span'));
    probe.style.color = `var(${name})`;
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }

  it('shows its text', () => {
    expect(render().textContent).toBe('PlayStation');
  });

  it('is a small raised label, without the border and shadow of a button', () => {
    const style = getComputedStyle(render());

    expect(style.fontSize).toBe('14px');
    expect(style.fontWeight).toBe('400');
    expect(style.padding).toBe('4px 8px');
    expect(style.backgroundColor).toBe(token('--color-surface-raised'));
    expect(style.borderTopStyle).toBe('none');
    expect(style.boxShadow).toBe('none');
  });

  it('cannot be focused', () => {
    const tag = render();
    document.body.appendChild(tag);
    tag.focus();

    expect(document.activeElement).not.toBe(tag);
    expect(tag.hasAttribute('tabindex')).toBeFalse();
    tag.remove();
  });
});
