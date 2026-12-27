import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ShellMessages {
  readonly notice = signal('').asReadonly();
  readonly announcement = signal('').asReadonly();

  showOnNextPage(_text: string): void {}
  announce(_text: string): void {}
  pageOpened(): void {}
}
