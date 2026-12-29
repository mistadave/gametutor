import { Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ICONS, IconName } from '../icon/icons';
import { StatusMessageComponent } from './status-message.component';

@Component({
  imports: [StatusMessageComponent],
  template: `
    <app-status-message
      [kind]="kind()"
      [heading]="heading()"
      [text]="text()"
      [headingLevel]="level()"
      [icon]="icon()"
    >
      <button type="button">Reload games</button>
    </app-status-message>
  `,
})
class HostComponent {
  readonly message = viewChild.required(StatusMessageComponent);
  readonly kind = signal<'loading' | 'empty' | 'error'>('empty');
  readonly heading = signal('No games yet');
  readonly text = signal('The catalogue is empty.');
  readonly level = signal<1 | 2 | 3>(2);
  readonly icon = signal<IconName>('gamepad');
}

describe('StatusMessageComponent', () => {
  let fixture: ComponentFixture<HostComponent>;

  async function render(): Promise<HTMLElement> {
    fixture.detectChanges();
    await fixture.whenStable();
    return (fixture.nativeElement as HTMLElement).querySelector('app-status-message') as HTMLElement;
  }

  function drawnPaths(element: HTMLElement): (string | null)[] {
    return Array.from(element.querySelectorAll('app-icon path'), (path) => path.getAttribute('d'));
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

  it('announces loading politely, with the text and no heading', async () => {
    fixture.componentInstance.kind.set('loading');
    fixture.componentInstance.text.set('Loading games…');
    const message = await render();

    expect(message.getAttribute('role')).toBe('status');
    expect(message.querySelector('p')?.textContent).toBe('Loading games…');
    expect(message.querySelector('h1, h2, h3')).toBeNull();
    expect(message.querySelector('app-icon')).toBeNull();
  });

  it('announces an error at once, with the warning icon whatever icon is named', async () => {
    fixture.componentInstance.kind.set('error');
    fixture.componentInstance.icon.set('search');
    const message = await render();

    expect(message.getAttribute('role')).toBe('alert');
    expect(message.querySelector('app-icon svg')?.getAttribute('width')).toBe('48');
    expect(drawnPaths(message)).toEqual([...ICONS['warning-diamond']]);
    expect(message.querySelector('h2')?.textContent).toBe('No games yet');
    expect(message.querySelector('p')?.textContent).toBe('The catalogue is empty.');
    expect(message.querySelector('button')?.textContent).toBe('Reload games');
    expect(getComputedStyle(message).borderTopColor).toBe(token('--color-danger'));
  });
});
