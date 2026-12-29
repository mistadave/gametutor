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
});
