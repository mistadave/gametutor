import { youtubeAddress } from './youtube';

const VIDEO = 'https://www.youtube.com/watch?v=aB3-_6789xY';
const PLAYLIST = 'https://www.youtube.com/playlist?list=PLab-_12';

describe('youtubeAddress', () => {
  const videos = [
    'youtube.com/watch?v=aB3-_6789xY',
    'youtube.com/watch/?v=aB3-_6789xY',
    'youtube.com/watch?feature=share&v=aB3-_6789xY&t=42#start',
    'youtube.com/shorts/aB3-_6789xY',
    'youtube.com/live/aB3-_6789xY?si=abc',
    'youtube.com/embed/aB3-_6789xY/',
    'youtu.be/aB3-_6789xY',
    'youtu.be/aB3-_6789xY?si=abc&t=3',
  ];

  it('gives the plain address of a video for each of its forms', () => {
    for (const rest of videos) {
      for (const start of ['https://', 'http://', 'https://www.', 'HTTPS://WWW.']) {
        expect(youtubeAddress(start + rest)).withContext(start + rest).toBe(VIDEO);
      }
      if (rest.startsWith('youtube.com')) {
        expect(youtubeAddress(`https://m.${rest}`)).withContext(`m.${rest}`).toBe(VIDEO);
      }
    }
    expect(youtubeAddress(`  ${VIDEO} `)).toBe(VIDEO);
  });

  it('gives the plain address of a playlist', () => {
    for (const address of [
      PLAYLIST,
      'https://youtube.com/playlist?list=PLab-_12',
      'https://m.youtube.com/playlist?list=PLab-_12',
      'http://www.youtube.com/playlist/?list=PLab-_12',
      'https://www.youtube.com/playlist?list=PLab-_12&si=abc#top',
      'https://www.youtube.com/playlist?feature=share&list=PLab-_12',
    ]) {
      expect(youtubeAddress(address)).withContext(address).toBe(PLAYLIST);
    }
  });

  it('takes an address with a video and a playlist for the video', () => {
    expect(youtubeAddress(`${VIDEO}&list=PLab-_12&index=2`)).toBe(VIDEO);
    expect(youtubeAddress('https://youtu.be/aB3-_6789xY?list=PLab-_12')).toBe(VIDEO);
  });

  it('gives null for every other address', () => {
    for (const address of [
      'https://www.youtube.com/watch?list=PLab-_12',
      'https://www.youtube.com/playlist',
      'https://www.youtube.com/playlist?list=',
      'https://www.youtube.com/playlist?list=PL%20ab',
      'https://www.youtube.com/playlist?list=PL.ab',
      'https://www.youtube.com/@somebody',
      'https://www.youtube.com/channel/UCab-_12345',
      'https://www.youtube.com/c/somebody',
      'https://www.youtube.com/user/somebody',
      'https://www.youtube.com/',
      'https://example.com/watch?v=aB3-_6789xY',
      'https://example.com/playlist?list=PLab-_12',
      'https://youtube.com.example.com/watch?v=aB3-_6789xY',
      'https://www.youtube.com:8080/watch?v=aB3-_6789xY',
      'https://www.youtube-nocookie.com/embed/aB3-_6789xY',
      'https://music.youtube.com/watch?v=aB3-_6789xY',
      'https://music.youtube.com/playlist?list=PLab-_12',
      'https://www.youtube.com/watch?v=aB3-_6789x',
      'https://www.youtube.com/watch?v=aB3-_6789xYz',
      'https://youtu.be/aB3-_6789x',
      'https://youtu.be/aB3-_6789xYz',
      'ftp://youtube.com/watch?v=aB3-_6789xY',
      'youtube.com/watch?v=aB3-_6789xY',
      'not an address',
      '',
    ]) {
      expect(youtubeAddress(address)).withContext(address).toBeNull();
    }
  });
});
