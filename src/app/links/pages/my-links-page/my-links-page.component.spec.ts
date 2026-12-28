import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { SessionService } from '@core/session.service';
import { FakeSessionService } from '@core/session.testing';
import { LinksApi } from '../../data/links.api';
import { FakeLinksApi, ownLink } from '../../data/links.testing';
import { MyLinksPageComponent } from './my-links-page.component';

describe('MyLinksPageComponent', () => {
  let api: FakeLinksApi;
  let session: FakeSessionService;
  let fixture: ComponentFixture<MyLinksPageComponent>;
  let element: HTMLElement;

  beforeEach(() => {
    api = new FakeLinksApi();
    session = new FakeSessionService();
    session.set({ status: 'member' });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: LinksApi, useValue: api },
        { provide: SessionService, useValue: session },
      ],
    });
  });

  afterEach(() => element.remove());

  /** The read starts here, so a test tells the fake its answer before. */
  function create() {
    fixture = TestBed.createComponent(MyLinksPageComponent);
    element = fixture.nativeElement;
    document.body.appendChild(element);
    fixture.detectChanges();
  }

  /** Lets the read finish and renders the answer. */
  async function loaded() {
    // A reload after a click starts only with the rendering.
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const heading = () => element.querySelector('h1')!;
  const titles = () => [...element.querySelectorAll('li app-link-row a')].map((a) => a.firstChild!.textContent);
  const button = (name: string) =>
    [...element.querySelectorAll('button')].find((b) => b.textContent!.trim() === name)!;

  it('has the heading "My links" and the rows in the order of the server', async () => {
    api.answerOwn([ownLink('b'), ownLink('a'), ownLink('c')]);
    create();
    await loaded();

    expect(heading().textContent!.trim()).toBe('My links');
    expect(titles()).toEqual(['Link b', 'Link a', 'Link c']);
    expect(element.querySelector('app-status-message')).toBeNull();
    // No count of the links.
    expect(element.textContent).not.toContain('3 links');
  });

  it('names the game of each link, under h2', async () => {
    api.answerOwn([ownLink('a'), ownLink('b', { game: { slug: 'hades', name: 'Hades' } })]);
    create();
    await loaded();

    expect(element.querySelectorAll('li h2').length).toBe(2);
    const games = [...element.querySelectorAll<HTMLAnchorElement>('li a[href^="/games/"]')];
    expect(games.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
      ['Elden Ring', '/games/elden-ring'],
      ['Hades', '/games/hades'],
    ]);
  });

  const NOTHING_TO_CHANGE = "You can't edit or delete links while your account is suspended.";

  it('tells a suspended member above the list why nothing can be changed', async () => {
    session.set({ status: 'suspended' });
    api.answerOwn([ownLink('a')]);
    create();
    await loaded();

    const line = [...element.querySelectorAll('p')].find((p) => p.textContent!.trim() === NOTHING_TO_CHANGE)!;
    expect(line).toBeDefined();
    expect(line.compareDocumentPosition(element.querySelector('ul')!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(titles()).toEqual(['Link a']);
  });

  for (const status of ['member', 'admin', 'detailsUnavailable'] as const) {
    it(`has no line about a suspension for ${status}`, async () => {
      session.set({ status });
      api.answerOwn([ownLink('a')]);
      create();
      await loaded();

      expect(element.textContent).not.toContain('suspended');
    });
  }

  it('says "Loading your links…" while the read has no answer', () => {
    api.holdOwn();
    create();

    expect(element.textContent).toContain('Loading your links…');
    expect(element.textContent).not.toContain('No links yet');
    expect(element.querySelector('li')).toBeNull();
  });

  it('leads to the catalogue when there are no links', async () => {
    create();
    await loaded();

    expect(element.querySelector('h2')!.textContent).toBe('No links yet');
    expect(element.textContent).toContain('Open a game and add your first tutorial link.');
    const browse = element.querySelector('a[href="/games"]')!;
    expect(browse.textContent!.trim()).toBe('Browse games');
    expect(element.querySelector('li')).toBeNull();
  });

  it('shows a failed load as an error, and reads again with the focus on the heading', async () => {
    const logged = spyOn(console, 'error');
    api.failOwn();
    create();
    await loaded();

    const box = element.querySelector('[role="alert"]')!;
    expect(box.querySelector('h2')!.textContent).toBe("Your links can't be loaded");
    expect(box.textContent).toContain('The server is not responding.');
    expect(element.textContent).not.toContain('No links yet');
    expect(logged).toHaveBeenCalled();

    api.answerOwn([ownLink('a')]);
    button('Reload links').click();
    await loaded();

    expect(titles()).toEqual(['Link a']);
    expect(document.activeElement).toBe(heading());
  });

  it('asks for the session again when the database refuses the read', async () => {
    spyOn(console, 'error');
    const refresh = spyOn(session, 'refresh').and.callThrough();
    api.failOwn('notAllowed');
    create();
    await loaded();

    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('holds no link any more once the page is left', async () => {
    api.answerOwn([ownLink('a')]);
    create();
    await loaded();
    const left = fixture.componentInstance as unknown as { links: { hasValue: () => boolean } };
    element.remove();
    fixture.destroy();

    expect(left.links.hasValue()).toBeFalse();

    api.holdOwn();
    create();
    expect(titles()).toEqual([]);
    expect(api.ownReads).toBe(2);
  });
});
