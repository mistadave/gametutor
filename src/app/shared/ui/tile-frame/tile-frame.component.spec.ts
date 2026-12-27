import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TileFrameComponent } from './tile-frame.component';

@Component({
  imports: [TileFrameComponent],
  template: `
    <a appTileFrame href="#games" [style.--tile-color]="color()">
      <span tileBand>Band</span>
      <p>Body</p>
    </a>
    <div appTileFrame tabindex="0">
      <span tileBand>Head</span>
      <p>Details</p>
    </div>
  `,
})
class HostComponent {
  readonly color = signal<string | null>(null);
}

describe('TileFrameComponent', () => {
  let fixture: ComponentFixture<HostComponent>;

  function element(selector: string): HTMLElement {
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector(selector) as HTMLElement;
  }

  /** A colour as the browser reports it, from the design token that names it. */
  function token(name: string): string {
    const probe = document.body.appendChild(document.createElement('span'));
    probe.style.color = `var(${name})`;
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }

  /** The child of the frame that holds the given element. */
  function part(frame: string, child: string): HTMLElement | null {
    return element(`${frame} ${child}`)?.parentElement ?? null;
  }

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
  });

  for (const frame of ['a', 'div[appTileFrame]']) {
    it(`puts the band slot above the rest of the content on ${frame}`, () => {
      const band = part(frame, '[tileBand]');
      const body = part(frame, 'p');

      expect(band).not.toBeNull();
      expect(body).not.toBeNull();
      expect(band).not.toBe(body);
      expect(band?.parentElement).toBe(element(frame));
      expect(body?.parentElement).toBe(element(frame));
      expect(band?.nextElementSibling).toBe(body);
    });
  }

  it('has a surface, a border and a hard shadow', () => {
    const style = getComputedStyle(element('a'));

    expect(style.backgroundColor).toBe(token('--color-surface'));
    expect(style.borderTopWidth).toBe('2px');
    expect(style.boxShadow).not.toBe('none');
    expect(style.textDecorationLine).toBe('none');
    expect(style.color).toBe(token('--color-text'));
  });

  it('colours the band from --tile-color, with the raised surface as fallback', () => {
    const band = part('a', '[tileBand]') as HTMLElement;

    expect(getComputedStyle(band).backgroundColor).toBe(token('--color-surface-raised'));

    fixture.componentInstance.color.set('var(--genre-rpg)');
    fixture.detectChanges();

    expect(getComputedStyle(band).backgroundColor).toBe(token('--genre-rpg'));
  });

  for (const [frame, transform] of [['a', 'matrix(1, 0, 0, 1, -4, -4)'], ['div[appTileFrame]', 'none']]) {
    it(`${transform === 'none' ? 'stays put' : 'lifts'} on keyboard focus as ${frame}`, () => {
      const target = element(frame);
      target.style.transition = 'none';
      target.focus();

      expect(document.activeElement).toBe(target);
      expect(getComputedStyle(target).display).toBe('flex');
      expect(getComputedStyle(target).transform).toBe(transform);
    });
  }
});
