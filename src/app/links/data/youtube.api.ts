import { Injectable } from '@angular/core';

/** The one request of the portal to another company: the title of a video or playlist. */
@Injectable({ providedIn: 'root' })
export class YoutubeApi {
  /** The title, or null for every kind of failure. Never rejects. */
  title(plainAddress: string, superseded: AbortSignal): Promise<string | null> {
    return Promise.resolve(null);
  }
}
