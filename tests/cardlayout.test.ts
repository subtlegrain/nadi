import { describe, it, expect } from 'vitest';
import { cardLayout, CARD_MAX_H } from '../src/core/cardlayout';

describe('weekly card layout', () => {
  it('footer and disclaimer stay on the canvas with 5 BP + 3 sugar rows, all warnings and misses', () => {
    const l = cardLayout({ slots: 3, low: 3, missed: 3, bp: 5, sugar: 3, anyOff: true });
    expect(l.bpY).toHaveLength(5);
    expect(l.sugarY).toHaveLength(3);
    expect(l.warnY!).toBeGreaterThan(l.sugarY[2]);
    expect(l.footerY).toBeGreaterThan(l.warnY!);
    expect(l.height).toBeGreaterThanOrEqual(l.footerY + 30); // room below the disclaimer's baseline
    expect(l.height).toBeLessThanOrEqual(CARD_MAX_H);
  });
  it('extra rows are capped, never pushed off the card', () => {
    const l = cardLayout({ slots: 3, low: 9, missed: 20, bp: 30, sugar: 30, anyOff: true });
    expect(l.lowY).toHaveLength(3);
    expect(l.missedY).toHaveLength(3);
    expect(l.height).toBeGreaterThanOrEqual(l.footerY + 30);
    expect(l.height).toBeLessThanOrEqual(CARD_MAX_H);
  });
  it('a quiet week is still a comfortable card', () => {
    const l = cardLayout({ slots: 1, low: 0, missed: 0, bp: 0, sugar: 0, anyOff: false });
    expect(l.warnY).toBeNull();
    expect(l.height).toBe(1070);
  });
});
