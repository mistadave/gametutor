import { TestBed } from '@angular/core/testing';

import { FilterMenuComponent } from './filter-menu.component';

describe('FilterMenuComponent', () => {
  async function render() {
    const fixture = TestBed.createComponent(FilterMenuComponent);
    fixture.componentRef.setInput('label', 'Genre');
    fixture.componentRef.setInput('options', [
      { value: 'rpg', label: 'RPG' },
      { value: 'shooter', label: 'Shooter' },
    ]);
    fixture.componentRef.setInput('selected', ['shooter']);
    await fixture.whenStable();
    fixture.detectChanges();
    const menu = fixture.nativeElement as HTMLElement;
    const toggle = menu.querySelector<HTMLButtonElement>('button[aria-expanded]')!;
    const panel = document.getElementById(toggle.getAttribute('aria-controls')!)!;
    const click = (button: HTMLButtonElement) => {
      button.click();
      fixture.detectChanges();
    };
    return { fixture, menu, toggle, panel, click };
  }

  it('shows how many are chosen and stays open for several choices', async () => {
    const { fixture, toggle, panel, click } = await render();
    const heard: string[] = [];
    fixture.componentInstance.toggled.subscribe((value) => heard.push(value));

    expect(toggle.textContent?.trim()).toBe('Genre (1)');
    expect(panel.hidden).toBeTrue();

    click(toggle);
    for (const button of panel.querySelectorAll('button')) click(button);

    expect(heard).toEqual(['rpg', 'shooter']);
    expect(panel.hidden).toBeFalse();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
  });

  it('closes on Escape with the focus back on its button, and on a click elsewhere', async () => {
    const { fixture, toggle, panel, click } = await render();

    click(toggle);
    const inside = panel.querySelector('button')!;
    inside.focus();
    inside.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(panel.hidden).toBeTrue();
    expect(document.activeElement).toBe(toggle);

    click(toggle);
    panel.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    fixture.detectChanges();
    expect(panel.hidden).toBeFalse();

    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    fixture.detectChanges();
    expect(panel.hidden).toBeTrue();
  });
});
