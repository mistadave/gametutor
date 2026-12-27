import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ICONS } from '../shared/ui/icon/icons';
import { NotFoundComponent } from './not-found.component';

describe('NotFoundComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  async function page(): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(NotFoundComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the message box of a missing page, with the search icon', async () => {
    const box = (await page()).querySelector('app-status-message');

    expect(box?.getAttribute('role')).toBe('status');
    expect(Array.from(box?.querySelectorAll('app-icon path') ?? [], (path) => path.getAttribute('d'))).toEqual([
      ...ICONS.search,
    ]);
  });

  it('says that there is no page, under a main heading', async () => {
    const element = await page();

    expect(element.querySelector('h1')?.textContent).toBe('Page not found');
    expect(element.querySelector('p')?.textContent).toBe('There is no page at this address.');
  });

  it('leads back to the games with the primary button', async () => {
    const links = (await page()).querySelectorAll('a');

    expect(links.length).toBe(1);
    expect(links[0]?.textContent).toBe('Back to games');
    expect(links[0]?.getAttribute('href')).toBe('/games');
    expect(links[0]?.classList).toContain('primary');
  });
});
