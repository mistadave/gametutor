import { TestBed } from '@angular/core/testing';

import { FilterGroupComponent } from './filter-group.component';

describe('FilterGroupComponent', () => {
  async function render() {
    const fixture = TestBed.createComponent(FilterGroupComponent);
    fixture.componentRef.setInput('label', 'Genre');
    fixture.componentRef.setInput('options', [
      { value: 'rpg', label: 'RPG', icon: 'sword' },
      { value: 'shooter', label: 'Shooter', icon: 'target' },
      { value: 'pc', label: 'PC' },
    ]);
    fixture.componentRef.setInput('selected', ['shooter']);
    fixture.detectChanges();
    await fixture.whenStable();
    const group = fixture.nativeElement as HTMLElement;
    const buttons = () => [...group.querySelectorAll('button')];
    return { fixture, group, buttons };
  }

  it('is a group named by its visible label', async () => {
    const { group } = await render();
    const label = document.getElementById(group.getAttribute('aria-labelledby') ?? '');

    expect(group.getAttribute('role')).toBe('group');
    expect(label?.textContent?.trim()).toBe('Genre');
    expect(group.contains(label)).toBeTrue();
  });

  it('gives two groups different label ids', async () => {
    const first = await render();
    const second = await render();

    expect(first.group.getAttribute('aria-labelledby')).not.toBe(second.group.getAttribute('aria-labelledby'));
  });

  it('shows one filter button per option, pressed for the selected values', async () => {
    const { buttons } = await render();

    expect(buttons().map((b) => b.textContent?.trim())).toEqual(['RPG', 'Shooter', 'PC']);
    expect(buttons().map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
    expect(buttons().every((b) => b.hasAttribute('appfilterbutton') && b.type === 'button')).toBeTrue();
  });

  it('shows a symbol only for options that have one, and only on wider screens', async () => {
    const { buttons } = await render();
    const symbols = buttons().map((b) => b.querySelector('app-icon'));
    const wide = window.matchMedia('(min-width: 640px)').matches;

    expect(symbols.map((symbol) => symbol !== null)).toEqual([true, true, false]);
    expect(getComputedStyle(symbols[0]!).display).toBe(wide ? 'flex' : 'none');
  });

  it('reports the value of the pressed button and leaves the selection to its owner', async () => {
    const { fixture, buttons } = await render();
    const heard: string[] = [];
    fixture.componentInstance.toggled.subscribe((value) => heard.push(value));

    buttons()[0].click();
    buttons()[1].click();
    fixture.detectChanges();

    expect(heard).toEqual(['rpg', 'shooter']);
    expect(buttons().map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
  });

  it('wraps its buttons onto further rows', async () => {
    const { group, buttons } = await render();
    group.style.width = '150px';

    expect(group.scrollWidth).toBeLessThanOrEqual(group.clientWidth);
    expect(new Set(buttons().map((b) => b.offsetTop)).size).toBeGreaterThan(1);
    expect(getComputedStyle(buttons()[0].parentElement!).columnGap).toBe('8px');
  });
});
