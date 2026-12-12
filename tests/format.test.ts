import { describe, it, expect } from 'vitest';
import { toDevanagari, fromDevanagari, groupNepali, fmtNum, fmtMoney, parseNum } from '../src/core/format';

describe('format', () => {
  it('Devanagari digits both ways', () => {
    expect(toDevanagari('130/85')).toBe('१३०/८५');
    expect(fromDevanagari('१३०/८५')).toBe('130/85');
  });
  it('lakh/crore grouping', () => {
    expect(groupNepali('123')).toBe('123');
    expect(groupNepali('1234')).toBe('1,234');
    expect(groupNepali('123456')).toBe('1,23,456');
    expect(groupNepali('12345678')).toBe('1,23,45,678');
    expect(fmtNum(123456)).toBe('१,२३,४५६');
    expect(fmtNum(123456, 'en')).toBe('1,23,456');
    expect(fmtNum(61.5, 'ne', 1)).toBe('६१.५');
  });
  it('money is integer paisa', () => {
    expect(fmtMoney(12345678)).toBe('रु. १,२३,४५६.७८');
    expect(fmtMoney(50000, 'en')).toBe('Rs. 500');
    expect(() => fmtMoney(1.5)).toThrow();
  });
  it('parses Devanagari input', () => {
    expect(parseNum('१३०')).toBe(130);
    expect(parseNum('६१.५')).toBe(61.5);
    expect(parseNum('abc')).toBeNull();
  });
});
