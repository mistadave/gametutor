import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LinkDialogComponent, ShownLink } from './link-dialog.component';

const URL_SHOWN = 'https://portal.test/join#token_hash=example-token&type=invite';
const INVITE: ShownLink = { name: 'kim@example.com', url: URL_SHOWN, joined: false, earlier: false };
const WARNING = 'Send it only to this person: anyone who has it can use it.';
const NEWEST = 'Use the newest link. An earlier one may no longer work.';
const BY_HAND = "Copying didn't work. Select the link and copy it by hand.";

describe('LinkDialogComponent', () => {
  let fixture: ComponentFixture<LinkDialogComponent>;
  let element: HTMLElement;
  let closes: number;

  beforeEach(() => {
    fixture = TestBed.createComponent(LinkDialogComponent);
    element = fixture.nativeElement;
    document.body.appendChild(element);
    closes = 0;
    fixture.componentInstance.closed.subscribe(() => closes++);
    fixture.detectChanges();
  });

  afterEach(() => element.remove());

  const dialog = () => element.querySelector('dialog')!;
  const field = () => element.querySelector('input')!;
  const button = (name: string) =>
    [...element.querySelectorAll('button')].find((b) => b.textContent!.trim() === name)!;
  const paragraphs = () =>
    [...element.querySelectorAll('dialog > p:not([role])')].map((p) => p.textContent!.trim());
  const status = () => element.querySelector('[role="status"]')!;
  const alert = () => element.querySelector('[role="alert"]')?.textContent?.trim();
  const selected = () => field().value.slice(field().selectionStart!, field().selectionEnd!);

  async function settle() {
    fixture.detectChanges();
    await new Promise((done) => setTimeout(done, 20));
    fixture.detectChanges();
  }

  async function show(link: ShownLink | null = INVITE) {
    fixture.componentRef.setInput('link', link);
    await settle();
  }

  async function press(name: string) {
    button(name).click();
    await settle();
  }

  it('stays closed without a link', () => {
    expect(dialog().open).toBeFalse();
    expect(element.querySelector('input')).toBeNull();
  });

  it('shows the title, the sentences and the warning of an invite', async () => {
    await show();

    expect(dialog().matches(':modal')).toBeTrue();
    expect(element.querySelector('h2')?.textContent?.trim()).toBe('Invite link for kim@example.com');
    expect(paragraphs()).toEqual([
      'Copy it now. It is shown only once. It works once and is valid for 24 hours.',
      WARNING,
    ]);
  });

  it('shows the title and the sentences of a recovery link', async () => {
    await show({ ...INVITE, name: 'Pixel_Pete', joined: true });

    expect(element.querySelector('h2')?.textContent?.trim()).toBe('Recovery link for Pixel_Pete');
    expect(paragraphs()).toEqual([
      'Copy it now. It is shown only once. It works once and expires within 24 hours.',
      WARNING,
    ]);
  });

  it('asks for the newest link only if an earlier one may exist', async () => {
    await show({ ...INVITE, earlier: true });

    expect(paragraphs()).toContain(NEWEST);
  });

  it('shows the link read-only and puts the focus on "Copy link"', async () => {
    await show();

    expect(element.querySelector('label')?.textContent?.trim()).toBe('Link');
    expect(field().value).toBe(URL_SHOWN);
    expect(field().readOnly).toBeTrue();
    expect(document.activeElement).toBe(button('Copy link'));
  });

  it('selects the whole link when the field is focused or clicked', async () => {
    await show();

    field().focus();
    expect(selected()).toBe(URL_SHOWN);

    field().setSelectionRange(3, 3);
    field().click();
    expect(selected()).toBe(URL_SHOWN);
  });

  it('copies the link, says so and leaves the button usable', async () => {
    const write = spyOn(navigator.clipboard, 'writeText').and.resolveTo();
    await show();
    const line = status();
    expect(line.textContent).toBe('');

    await press('Copy link');

    expect(write).toHaveBeenCalledOnceWith(URL_SHOWN);
    expect(status()).toBe(line);
    expect(line.textContent?.trim()).toBe('Link copied.');
    expect(button('Copy link').disabled).toBeFalse();
    expect(button('Copy link').getAttribute('aria-disabled')).toBeNull();
    expect(alert()).toBeUndefined();
  });

  it('selects the link for copying by hand when the clipboard refuses', async () => {
    spyOn(navigator.clipboard, 'writeText').and.rejectWith(new DOMException('no', 'NotAllowedError'));
    await show();

    await press('Copy link');

    expect(alert()).toBe(BY_HAND);
    expect(status().textContent?.trim()).toBe('');
    expect(document.activeElement).toBe(field());
    expect(selected()).toBe(URL_SHOWN);
  });

  it('does the same when there is no clipboard, as over plain http', async () => {
    spyOnProperty(navigator, 'clipboard', 'get').and.returnValue(undefined as unknown as Clipboard);
    await show();

    await press('Copy link');

    expect(alert()).toBe(BY_HAND);
    expect(document.activeElement).toBe(field());
    expect(selected()).toBe(URL_SHOWN);
  });

  it('closes with "Close link" and reports it once', async () => {
    await show();

    await press('Close link');

    expect(dialog().open).toBeFalse();
    expect(closes).toBe(1);
  });

  it('reports Escape as closing too, and opens again for the next link', async () => {
    await show();

    dialog().requestClose();
    await settle();
    expect(closes).toBe(1);

    await show(null);
    await show({ ...INVITE, name: 'sam@example.com' });
    expect(dialog().matches(':modal')).toBeTrue();
  });

  it('starts over for the next link and keeps nothing of the last one', async () => {
    spyOn(navigator.clipboard, 'writeText').and.resolveTo();
    await show();
    await press('Copy link');
    await press('Close link');

    await show(null);
    expect(element.innerHTML).not.toContain('example-token');
    expect(element.querySelector('input')).toBeNull();

    await show();
    expect(status().textContent?.trim()).toBe('');
  });
});
