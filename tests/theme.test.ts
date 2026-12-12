import { describe, it, expect } from 'vitest';
import { PALETTE, TEXT_PAIRS, EDGE_PAIRS, contrast } from '../src/core/theme';

describe('accessibility: colour contrast', () => {
  for (const [fg, bg] of TEXT_PAIRS) {
    it(`${fg} on ${bg} is at least 7:1`, () => {
      expect(contrast(PALETTE[fg], PALETTE[bg])).toBeGreaterThanOrEqual(7);
    });
  }
  for (const [fg, bg] of EDGE_PAIRS) {
    it(`${fg} edge on ${bg} is at least 3:1`, () => expect(contrast(PALETTE[fg], PALETTE[bg])).toBeGreaterThanOrEqual(3));
  }
  it('black on white is 21:1', () => expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 1));
});
