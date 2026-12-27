import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ShellMessages {
  private readonly pageNotice = signal('');
  private readonly liveAnnouncement = signal('');
  private nextNotice = '';

  readonly notice = this.pageNotice.asReadonly();
  readonly announcement = this.liveAnnouncement.asReadonly();

  showOnNextPage(text: string): void {
    this.nextNotice = text;
  }

  announce(text: string): void {
    this.liveAnnouncement.set(text);
  }

  pageOpened(): void {
    this.pageNotice.set(this.nextNotice);
    this.nextNotice = '';
  }
}
