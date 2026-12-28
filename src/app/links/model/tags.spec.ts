import { parseTags, suggestTags, takeTag } from './tags';

describe('parseTags', () => {
  it('splits at commas, trims, collapses inner spaces, lowers the case and drops empty and repeated ones', () => {
    expect(parseTags('Boss, BOSS,  boss  fight ,, ')).toEqual(['boss', 'boss fight']);
  });

  it('gives no tag for an empty text', () => {
    expect(parseTags('')).toEqual([]);
    expect(parseTags(' , ,')).toEqual([]);
  });

  it('keeps the order in which the tags were typed', () => {
    expect(parseTags('zelda,build,Zelda')).toEqual(['zelda', 'build']);
  });
});

describe('suggestTags', () => {
  const inUse = ['boss', 'build', 'boss fight', 'beginners', 'map', 'lore', 'co-op', 'speedrun', 'secrets', 'pvp'];

  it('gives the first 8 for an empty field, in the order of the list', () => {
    expect(suggestTags('', inUse)).toEqual(inUse.slice(0, 8));
  });

  it('gives only those that start with what stands after the last comma, ignoring case', () => {
    expect(suggestTags('BO', inUse)).toEqual(['boss', 'boss fight']);
    expect(suggestTags('map, bu', inUse)).toEqual(['build']);
    expect(suggestTags('map,  Boss  F', inUse)).toEqual(['boss fight']);
    expect(suggestTags('zz', inUse)).toEqual([]);
  });

  it('gives none that is already in the field', () => {
    expect(suggestTags('Boss, build, b', inUse)).toEqual(['boss fight', 'beginners']);
    expect(suggestTags('boss', inUse)).toEqual(['boss fight']);
  });

  it('gives none once 5 tags are entered, but still completes the fifth', () => {
    expect(suggestTags('a, b, c, d, e, ', inUse)).toEqual([]);
    expect(suggestTags('a, b, c, d, e, bo', inUse)).toEqual([]);
    expect(suggestTags('a, b, c, d, bu', inUse)).toEqual(['build']);
  });
});

describe('takeTag', () => {
  it('puts the tag in place of the part after the last comma and ends with a comma', () => {
    expect(takeTag('boss, bu', 'build')).toBe('boss, build, ');
    expect(takeTag('', 'boss')).toBe('boss, ');
    expect(takeTag('bo', 'boss')).toBe('boss, ');
    expect(takeTag('map,boss, ', 'build')).toBe('map,boss, build, ');
  });
});
