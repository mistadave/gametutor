import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DialogComponent } from './dialog.component';

@Component({
  imports: [DialogComponent],
  template: `
    <button type="button" class="opener" (click)="open.set(true)">Open</button>
    <app-dialog heading="Remove the invite?" [open]="open()" (closed)="closed()">
      <button type="button" class="first">Keep invite</button>
      <button type="button" class="wanted" autofocus>Remove invite</button>
      @if (tall()) {
        <div class="tall" style="height: 200vh; flex-shrink: 0"></div>
      }
    </app-dialog>
  `,
})
class HostComponent {
  readonly open = signal(false);
  readonly tall = signal(false);
  closes = 0;

  closed(): void {
    this.closes++;
    this.open.set(false);
  }
}

describe('DialogComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let element: HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    element = fixture.nativeElement;
    document.body.appendChild(element);
    fixture.detectChanges();
  });

  afterEach(() => element.remove());

  const dialog = () => element.querySelector('dialog')!;
  const opener = () => element.querySelector<HTMLButtonElement>('.opener')!;

  /** The browser reports a close in a task of its own. */
  async function settle() {
    fixture.detectChanges();
    await new Promise((done) => setTimeout(done, 20));
    fixture.detectChanges();
  }

  async function openFromButton() {
    opener().focus();
    opener().click();
    await settle();
  }

  it('opens as a modal named by its heading', async () => {
    await openFromButton();

    expect(dialog().matches(':modal')).toBeTrue();
    const name = document.getElementById(dialog().getAttribute('aria-labelledby') ?? '');
    expect(name?.tagName).toBe('H2');
    expect(name?.textContent?.trim()).toBe('Remove the invite?');
  });

  it('closes on the close request of Escape and reports it once', async () => {
    await openFromButton();

    dialog().requestClose();
    await settle();

    expect(dialog().open).toBeFalse();
    expect(fixture.componentInstance.closes).toBe(1);
  });

  it('closes when open turns false, and opens again', async () => {
    await openFromButton();

    fixture.componentInstance.open.set(false);
    await settle();
    expect(dialog().open).toBeFalse();
    expect(fixture.componentInstance.closes).toBe(1);

    await openFromButton();
    expect(dialog().matches(':modal')).toBeTrue();
  });
});
