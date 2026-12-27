import { TestBed } from '@angular/core/testing';

import { ShellMessages } from './shell-messages.service';

describe('ShellMessages', () => {
  it('shows a notice on the next page only', () => {
    const messages = TestBed.inject(ShellMessages);
    messages.showOnNextPage('Welcome');
    expect(messages.notice()).toBe('');

    messages.pageOpened();
    expect(messages.notice()).toBe('Welcome');

    messages.pageOpened();
    expect(messages.notice()).toBe('');
  });

  it('updates the screen-reader announcement independently of page notices', () => {
    const messages = TestBed.inject(ShellMessages);
    messages.announce('You are signed out.');
    expect(messages.announcement()).toBe('You are signed out.');
    expect(messages.notice()).toBe('');
  });
});
