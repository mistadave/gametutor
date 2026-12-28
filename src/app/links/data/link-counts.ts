import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LinkCounts {
  of(_slug: string): number | undefined {
    return undefined;
  }

  refresh(): void {}
}
