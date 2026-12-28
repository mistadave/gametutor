import { convertToParamMap } from '@angular/router';

import { link } from '../data/links.testing';
import {
  filterLinks,
  LinkFilter,
  NO_LINK_FILTER,
  offeredLanguages,
  offeredTypes,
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
  it('gives every link without a filter', () => {
    expect(ids({})).toEqual(['video-de', 'video-en', 'wiki-de', 'forum-en']);
  });

  it('narrows by one type', () => {
    expect(ids({ types: ['video'] })).toEqual(['video-de', 'video-en']);
  });

  it('takes either of two types', () => {
    expect(ids({ types: ['wiki', 'forum'] })).toEqual(['wiki-de', 'forum-en']);
  });

  it('narrows by language', () => {
    expect(ids({ languages: ['en'] })).toEqual(['video-en', 'forum-en']);
  });

  it('wants both the type and the language', () => {
    expect(ids({ types: ['video'], languages: ['de'] })).toEqual(['video-de']);
    expect(ids({ types: ['wiki'], languages: ['en'] })).toEqual([]);
  });
});

describe('the filter in the address', () => {
  it('is empty for an empty address', () => {
    expect(read({})).toEqual(NO_LINK_FILTER);
  });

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

  it('takes an empty group out of the address', () => {
    expect(toLinkQueryParams(NO_LINK_FILTER)).toEqual({ type: null, language: null });
  });
});

describe('the offered values', () => {
  const values = (entries: readonly { value: string }[]) => entries.map((entry) => entry.value);
  const mixed = [link('a', { type: 'tool', language: 'other' }), link('b', { language: 'fr' }), link('c')];

  it('are those of the links, each once and in the fixed order', () => {
    expect(values(offeredTypes(mixed, NO_LINK_FILTER))).toEqual(['video', 'tool']);
    expect(values(offeredLanguages(mixed, NO_LINK_FILTER))).toEqual(['de', 'fr', 'other']);
  });

  it('include those chosen in the address, although no link has them', () => {
    const chosen = filter({ types: ['wiki'], languages: ['it'] });

    expect(values(offeredTypes(mixed, chosen))).toEqual(['video', 'wiki', 'tool']);
    expect(values(offeredLanguages(mixed, chosen))).toEqual(['de', 'fr', 'it', 'other']);
  });

  it('carry their label, and a type its symbol', () => {
    expect(offeredTypes([link('a')], NO_LINK_FILTER)).toEqual([{ value: 'video', label: 'Video', icon: 'video' }]);
    expect(offeredLanguages([link('a')], NO_LINK_FILTER)).toEqual([{ value: 'de', label: 'German' }]);
  });
});
