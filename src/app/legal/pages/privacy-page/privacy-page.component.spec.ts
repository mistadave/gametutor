import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AppConfig, AppConfigService } from '@core/app-config';
import { PrivacyPageComponent } from './privacy-page.component';

const SECTIONS = [
  '1. Who is responsible and how to reach them',
  '2. What is stored when you only browse',
  '3. What is stored about members',
  '4. Who can see it',
  '5. Storage in your browser',
  '6. Why it is stored',
  '7. Services that process the data',
  '8. How long it is kept, including backups',
  '9. Your rights',
  '10. Changes to this notice',
];

describe('PrivacyPageComponent', () => {
  let load: jasmine.Spy<AppConfigService['load']>;
  let fixture: ComponentFixture<PrivacyPageComponent>;

  beforeEach(() => {
    load = jasmine.createSpy('load').and.resolveTo({ privacyContact: 'Ask in the group chat' });
    TestBed.configureTestingModule({ providers: [{ provide: AppConfigService, useValue: { load } }] });
    // The failure cases log the raw error.
    spyOn(console, 'error');
  });

  async function render(): Promise<HTMLElement> {
    fixture = TestBed.createComponent(PrivacyPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function headings(page: HTMLElement): (string | undefined)[] {
    return Array.from(page.querySelectorAll('h2'), (h) => h.textContent?.trim());
  }

  function alert(page: HTMLElement): HTMLElement | null {
    return page.querySelector<HTMLElement>('app-notice');
  }

  it('has a title, the version and ten numbered sections', async () => {
    const page = await render();

    expect(page.querySelector('h1')?.textContent).toBe('Privacy notice');
    expect(page.textContent).toContain('Version 1 · Last updated ');
    expect(page.querySelector('time')?.getAttribute('datetime')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(headings(page)).toEqual(SECTIONS);
    expect(page.textContent).toContain('not legal advice');
  });

  it('shows the contact in the first section as plain text', async () => {
    const page = await render();

    expect(page.querySelector('section')?.textContent).toContain('Ask in the group chat');
    expect(alert(page)).toBeNull();
    expect(page.textContent).not.toContain('[Contact not set yet]');
  });

  it('shows markup in the contact literally', async () => {
    load.and.resolveTo({ privacyContact: '<b>the admin</b>' });
    const page = await render();

    expect(page.querySelector('b')).toBeNull();
    expect(page.querySelector('section')?.textContent).toContain('<b>the admin</b>');
  });

  const without: [string, () => Promise<Partial<AppConfig>>][] = [
    ['empty', () => Promise.resolve({ privacyContact: '' })],
    ['only spaces', () => Promise.resolve({ privacyContact: '  ' })],
    ['missing', () => Promise.resolve({})],
    ['not loadable', () => Promise.reject(new Error('config.json could not be loaded: status 404'))],
  ];
  for (const [name, answer] of without) {
    it(`marks a contact that is ${name} with an alert, and keeps all text`, async () => {
      load.and.callFake(answer);
      const page = await render();

      expect(alert(page)?.textContent).toContain('[Contact not set yet]');
      expect(alert(page)?.querySelector('app-icon')).not.toBeNull();
      expect(headings(page)).toEqual(SECTIONS);
    });
  }

  it('shows neither contact nor placeholder while the setting loads, for 10 seconds at most', async () => {
    const deadline = new AbortController();
    const timeout = spyOn(AbortSignal, 'timeout').and.returnValue(deadline.signal);
    load.and.callFake(
      (signal) =>
        new Promise((_resolve, reject) => signal?.addEventListener('abort', () => reject(signal.reason))),
    );
    fixture = TestBed.createComponent(PrivacyPageComponent);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelectorAll('h2').length).toBe(10);
    expect(alert(page)).toBeNull();
    expect(page.textContent).not.toContain('[Contact not set yet]');
    expect(timeout).toHaveBeenCalledOnceWith(10_000);

    deadline.abort();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(alert(page)?.textContent).toContain('[Contact not set yet]');
  });
});
