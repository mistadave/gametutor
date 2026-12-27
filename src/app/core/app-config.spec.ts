import { TestBed } from '@angular/core/testing';

import { AppConfigService } from './app-config';

describe('AppConfigService', () => {
  let fetchSpy: jasmine.Spy<typeof window.fetch>;
  let service: AppConfigService;

  function answer(body: unknown, status = 200): Promise<Response> {
    return Promise.resolve(new Response(JSON.stringify(body), { status }));
  }

  beforeEach(() => {
    fetchSpy = spyOn(window, 'fetch');
    service = TestBed.inject(AppConfigService);
  });

  it('rejects a missing config.json with the status', async () => {
    fetchSpy.and.callFake(() => answer({}, 404));

    await expectAsync(service.load()).toBeRejectedWithError(/status 404/);
  });

  it('passes the abort signal on and asks past every cache', async () => {
    fetchSpy.and.callFake(() => answer({ privacyContact: 'Ask in the group chat' }));
    const { signal } = new AbortController();

    const config = await service.load(signal);

    expect(config.privacyContact).toBe('Ask in the group chat');
    expect(fetchSpy).toHaveBeenCalledOnceWith('config.json', { cache: 'no-store', signal });
  });

  it('reads config.json again each time', async () => {
    fetchSpy.and.callFake(() => answer({}));

    await service.load();
    await service.load();

    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});
