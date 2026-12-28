import { parseTags } from './tags';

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
