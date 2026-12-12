import { describe, it, expect } from 'vitest';
import { adToBs, bsToAd, fmtBs, lastDays, daysBetween } from '../src/core/bsdate';

// Known New Year / landmark dates. Both directions must hold.
const PAIRS: [string, string][] = [
  ['2080-01-01', '2023-04-14'],
  ['2081-01-01', '2024-04-13'],
  ['2082-01-01', '2025-04-14'],
  ['2072-01-12', '2015-04-25'],
  ['2072-06-03', '2015-09-20'],
];
const ymd = (s: string) => { const [y, m, d] = s.split('-').map(Number); return { y, m, d }; };

describe('BS <-> AD (nepali-date-converter 3.4.2)', () => {
  for (const [bs, ad] of PAIRS) {
    it(`BS ${bs} -> AD ${ad}`, () => expect(bsToAd(ymd(bs))).toEqual(ymd(ad)));
    it(`AD ${ad} -> BS ${bs}`, () => expect(adToBs(ymd(ad))).toEqual(ymd(bs)));
  }
  it('formats a BS date in Nepali and English', () => {
    expect(fmtBs('2023-04-14', 'ne', true)).toBe('१ बैशाख २०८०');
    expect(fmtBs('2023-04-14', 'en', true)).toBe('1 Baisakh 2080');
  });
  it('day helpers', () => {
    expect(lastDays('2024-03-02', 3)).toEqual(['2024-02-29', '2024-03-01', '2024-03-02']);
    expect(daysBetween('2024-02-28', '2024-03-01')).toBe(2);
  });
});
