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

  it('reads config.json again each time', async () => {
    fetchSpy.and.callFake(() => answer({}));

    await service.load();
    await service.load();

    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});
