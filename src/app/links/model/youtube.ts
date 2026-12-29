const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const LIST_ID = /^[A-Za-z0-9_-]+$/;

/**
 * "https://www.youtube.com/watch?v=ID", "https://www.youtube.com/playlist?list=ID", or null for every
 * other address. The forms are those the database takes for one video or playlist.
 */
export function youtubeAddress(address: string): string | null {
  let url: URL;
  try {
    url = new URL(address.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  // The host holds a port that is not the usual one, which makes it another site.
  const host = url.host.replace(/^www\./, '');
  const path = url.pathname.replace(/\/$/, '');
  const youtube = host === 'youtube.com' || host === 'm.youtube.com';

  let video: string | null | undefined;
  if (host === 'youtu.be') video = path.slice(1);
  else if (youtube && path === '/watch') video = url.searchParams.get('v');
  else if (youtube) video = /^\/(?:shorts|live|embed)\/([^/]+)$/.exec(path)?.[1];
  // The video comes first: a list beside it does not make the address a playlist.
  if (video && VIDEO_ID.test(video)) return `https://www.youtube.com/watch?v=${video}`;

  const list = youtube && path === '/playlist' ? url.searchParams.get('list') : null;
  return list && LIST_ID.test(list) ? `https://www.youtube.com/playlist?list=${list}` : null;
}
