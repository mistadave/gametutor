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
});
