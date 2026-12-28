import { TestBed } from '@angular/core/testing';

import { IconComponent } from './icon.component';
import { ICONS } from './icons';

describe('IconComponent', () => {
  // Widened, so that the spec states the names itself.
  const icons: Record<string, readonly string[]> = ICONS;

  async function render(name: string, size?: 24 | 48): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(IconComponent);
    fixture.componentRef.setInput('name', name);
    if (size) {
      fixture.componentRef.setInput('size', size);
    }
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  function drawnPaths(element: HTMLElement): (string | null)[] {
    return Array.from(element.querySelectorAll('svg path'), (path) => path.getAttribute('d'));
  }

  it('draws the path of the named icon', async () => {
    const drawn = drawnPaths(await render('search'));

    expect(drawn.length).toBe(1);
    expect(drawn).toEqual([...(icons['search'] ?? [])]);
  });

  it('draws both paths of an icon with two paths', async () => {
    const drawn = drawnPaths(await render('gamepad'));

    expect(drawn.length).toBe(2);
    expect(drawn).toEqual([...(icons['gamepad'] ?? [])]);
  });

  for (const [asked, expected] of [[undefined, '24'], [24, '24'], [48, '48']] as const) {
    it(`is ${expected} wide and high for size ${asked ?? 'left out'}`, async () => {
      const svg = (await render('search', asked)).querySelector('svg');

      expect(svg?.getAttribute('width')).toBe(expected);
      expect(svg?.getAttribute('height')).toBe(expected);
      expect(svg?.getAttribute('viewBox')).toBe('0 0 24 24');
    });
  }

  it('is hidden from screen readers', async () => {
    const element = await render('search');

    expect(element.getAttribute('aria-hidden')).toBe('true');
  });

  it('has the 24 icons of the design', () => {
    expect(Object.keys(ICONS).sort()).toEqual([
      'arrow-left',
      'article',
      'blocks',
      'book-open',
      'box',
      'car',
      'castle',
      'crown',
      'external-link',
      'gamepad',
      'human-arms-up',
      'link',
      'map',
      'message',
      'search',
      'sliders',
      'sword',
      'target',
      'tool-case',
      'trophy',
      'users',
      'video',
      'warning-diamond',
      'zap',
    ]);
  });
});
