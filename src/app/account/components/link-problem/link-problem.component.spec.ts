import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { LinkProblem, LinkProblemComponent } from './link-problem.component';

describe('LinkProblemComponent', () => {
  let fixture: ComponentFixture<LinkProblemComponent>;
  let element: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(LinkProblemComponent);
    element = fixture.nativeElement;
    document.body.appendChild(element);
  });

  afterEach(() => element.remove());

  function show(kind: 'invite' | 'recovery', problem: LinkProblem, pseudonym?: string) {
    fixture.componentRef.setInput('kind', kind);
    fixture.componentRef.setInput('problem', problem);
    fixture.componentRef.setInput('pseudonym', pseudonym);
    fixture.detectChanges();
  }
  const text = (selector: string) => element.querySelector(selector)?.textContent?.trim();

  const boxes: [string, 'invite' | 'recovery', LinkProblem, string | undefined, string, string][] = [
    ['dead invite link', 'invite', 'dead', undefined, 'This invite link no longer works', 'Ask the admin for a new link.'],
    ['dead recovery link', 'recovery', 'dead', undefined, 'This recovery link no longer works', 'Ask the admin for a new link.'],
    ['incomplete link', 'recovery', 'incomplete', undefined, 'This link is incomplete', 'Open the link exactly as the admin sent it.'],
    ['link for somebody signed in', 'invite', 'signOutFirst', 'Alex', 'Sign out to use this link', 'You are signed in as Alex.'],
    ['link without a known name', 'recovery', 'signOutFirst', undefined, 'Sign out to use this link', 'You are signed in.'],
    ['join page for a member', 'invite', 'signedIn', 'Alex', 'You are already signed in', 'You are signed in as Alex.'],
    ['recovery page for a member', 'recovery', 'signedIn', 'Alex', 'You need a recovery link', 'Ask the admin for one.'],
  ];

  for (const [name, kind, problem, pseudonym, heading, body] of boxes) {
    it(`explains the ${name}`, () => {
      show(kind, problem, pseudonym);

      expect(text('h1')).toBe(heading);
      expect(element.textContent).toContain(body);
      expect(text('a')).toBe('Back to games');
      expect(element.querySelector('app-status-message')!.getAttribute('role')).toBe('status');
    });
  }

  it('offers to sign out only where that helps, and asks once', () => {
    let asked = 0;
    fixture.componentInstance.signOut.subscribe(() => asked++);

    show('invite', 'signedIn');
    expect(element.querySelector('button')).toBeNull();

    show('invite', 'signOutFirst');
    expect(text('button')).toBe('Sign out and continue');
    element.querySelector('button')!.click();
    fixture.componentRef.setInput('pending', true);
    fixture.detectChanges();
    element.querySelector('button')!.click();

    expect(element.querySelector('button')!.getAttribute('aria-disabled')).toBe('true');
    expect(asked).toBe(1);
  });

  it('takes the focus for a dead link, which follows a press, and for nothing else', () => {
    show('invite', 'incomplete');
    expect(document.activeElement).not.toBe(element.querySelector('h1'));

    show('invite', 'dead');
    expect(document.activeElement).toBe(element.querySelector('h1'));
  });
});
