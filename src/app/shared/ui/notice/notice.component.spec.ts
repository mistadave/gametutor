import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ICONS } from '../icon/icons';
import { NoticeComponent } from './notice.component';

@Component({
  imports: [NoticeComponent],
  template: `
    <app-notice [kind]="kind()" [heading]="heading()">
      <p>Text of the notice</p>
      <button type="button">Act</button>
    </app-notice>
  `,
})
class HostComponent {
  readonly kind = signal<'info' | 'alert'>('alert');
  readonly heading = signal('Watch out');
}

describe('NoticeComponent', () => {
  let fixture: ComponentFixture<HostComponent>;

  function render(): HTMLElement {
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector('app-notice') as HTMLElement;
  }

  /** A colour as the browser reports it, from the design token that names it. */
  function token(name: string): string {
    const probe = document.body.appendChild(document.createElement('span'));
    probe.style.color = `var(${name})`;
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
  });

  it('marks an alert with the danger border and the warning sign', () => {
    const notice = render();
    const paths = Array.from(notice.querySelectorAll('app-icon path'), (p) => p.getAttribute('d'));

    expect(paths).toEqual([...ICONS['warning-diamond']]);
    expect(notice.querySelector('app-icon svg')?.getAttribute('width')).toBe('24');
    expect(getComputedStyle(notice).borderTopColor).toBe(token('--color-danger'));
  });

  it('shows information without sign and without the danger border', () => {
    fixture.componentInstance.kind.set('info');
    const notice = render();

    expect(notice.querySelector('app-icon')).toBeNull();
    expect(getComputedStyle(notice).borderTopStyle).toBe('solid');
    expect(getComputedStyle(notice).borderTopColor).toBe(token('--color-border'));
  });

  it('writes the heading as bold body text, not as a heading element', () => {
    const notice = render();
    const heading = notice.querySelector('strong') as HTMLElement;

    expect(heading?.textContent).toBe('Watch out');
    expect(notice.querySelector('h1, h2, h3, h4, h5, h6')).toBeNull();
    expect(heading && getComputedStyle(heading).fontWeight).toBe('700');
    expect(heading && getComputedStyle(heading).fontSize).toBe('16px');
  });

  it('gives a projected paragraph no margin of its own', () => {
    const style = getComputedStyle(render().querySelector('p')!);

    expect(style.marginTop).toBe('0px');
    expect(style.marginBottom).toBe('0px');
  });

  it('keeps the projected text and action, and sets no role', () => {
    const notice = render();

    expect(notice.querySelector('p')?.textContent).toBe('Text of the notice');
    expect(notice.querySelector('button')?.textContent).toBe('Act');
    expect(notice.hasAttribute('role')).toBeFalse();
    expect(notice.querySelector('[role]')).toBeNull();
  });
});
