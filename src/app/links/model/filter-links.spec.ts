import { convertToParamMap } from '@angular/router';

import { link } from '../data/links.testing';
import {
  filterLinks,
  LinkFilter,
  NO_LINK_FILTER,
  readLinkFilter,
  toLinkQueryParams,
} from './filter-links';

const LINKS = [
  link('video-de'),
  link('video-en', { language: 'en' }),
  link('wiki-de', { type: 'wiki' }),
  link('forum-en', { type: 'forum', language: 'en' }),
];

function filter(part: Partial<LinkFilter> = {}): LinkFilter {
  return { ...NO_LINK_FILTER, ...part };
}

const ids = (part: Partial<LinkFilter>) => filterLinks(LINKS, filter(part)).map((entry) => entry.id);
const read = (params: Record<string, string | string[]>) => readLinkFilter(convertToParamMap(params));

describe('filterLinks', () => {
  it('wants both the type and the language', () => {
    expect(ids({ types: ['video'], languages: ['de'] })).toEqual(['video-de']);
    expect(ids({ types: ['wiki'], languages: ['en'] })).toEqual([]);
  });
});

describe('the filter in the address', () => {
  it('reads both keys, each value once and in the fixed order', () => {
    const asked = read({ language: ['en', 'de', 'en'], type: ['wiki', 'video', 'wiki'] });

    expect(asked).toEqual({ types: ['video', 'wiki'], languages: ['de', 'en'] });
  });

  it('drops unknown values, markup among them', () => {
    const asked = read({ type: ['<img src=x onerror=alert(1)>', 'Video', 'forum'], language: ['xx', ''] });

    expect(asked).toEqual({ types: ['forum'], languages: [] });
  });

  it('is written with "type" before "language"', () => {
    const params = toLinkQueryParams({ types: ['video', 'wiki'], languages: ['de'] });

    expect(Object.entries(params)).toEqual([
      ['type', ['video', 'wiki']],
      ['language', ['de']],
    ]);
  });
});
