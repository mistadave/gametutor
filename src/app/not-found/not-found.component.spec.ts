import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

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

  it('leads back to the games with the primary button', async () => {
    const links = (await page()).querySelectorAll('a');

    expect(links.length).toBe(1);
    expect(links[0]?.textContent).toBe('Back to games');
    expect(links[0]?.getAttribute('href')).toBe('/games');
    expect(links[0]?.classList).toContain('primary');
  });
});
