import { Injectable } from '@angular/core';

/** The longest title of a link. */
const MAX_TITLE_LENGTH = 150;

/** Not in the middle of a character of two units. */
function cut(title: string): string {
  return title.slice(0, MAX_TITLE_LENGTH).replace(/[\uD800-\uDBFF]$/, '');
}

/** The one request of the portal to another company: the title of a video or playlist. */
@Injectable({ providedIn: 'root' })
export class YoutubeApi {
  /**
   * The title, or null for every kind of failure. Never rejects. `plainAddress` is what
   * youtubeAddress gives, so that YouTube learns nothing but the id.
   */
  async title(plainAddress: string, superseded: AbortSignal): Promise<string | null> {
    try {
      const response = await fetch(
        `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(plainAddress)}`,
        {
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          signal: AbortSignal.any([superseded, AbortSignal.timeout(5_000)]),
        },
      );
      if (!response.ok) return null;
      // Foreign text: only a text is taken, and only as the value of a field.
      const { title } = (await response.json()) as { title?: unknown };
      return typeof title === 'string' ? cut(title.trim()) || null : null;
    } catch {
      return null;
    }
  }
}
