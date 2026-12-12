import { describe, it, expect } from 'vitest';
import { flag, outOfRange, readingFlags, validBp, plausible, readingsOn, validRange } from '../src/core/vitals';
import type { Reading, Targets } from '../src/core/types';

const bp = (sys: number, dia: number, pulse?: number): Reading => ({ id: 'x', at: new Date('2026-12-14T08:00').getTime(), kind: 'bp', sys, dia, pulse });

describe('range flagging against the family-entered targets', () => {
  it('no target means no marker, ever', () => {
    expect(flag(250, undefined)).toBe('unset');
    expect(flag(250, {})).toBe('unset');
    expect(outOfRange(bp(220, 130), {})).toBe(false);
  });
  it('inclusive bounds', () => {
    const r = { min: 100, max: 140 };
    expect(flag(100, r)).toBe('in');
    expect(flag(140, r)).toBe('in');
    expect(flag(99, r)).toBe('below');
    expect(flag(141, r)).toBe('above');
  });
  it('one-sided ranges', () => {
    expect(flag(150, { max: 140 })).toBe('above');
    expect(flag(20, { max: 140 })).toBe('in');
    expect(flag(60, { min: 70 })).toBe('below');
  });
  it('flags each BP part separately using her own targets', () => {
    const t: Targets = { sys: { max: 140 }, dia: { max: 90 }, pulse: { min: 60, max: 100 } };
    expect(readingFlags(bp(130, 85, 72), t).map((x) => x.flag)).toEqual(['in', 'in', 'in']);
    expect(readingFlags(bp(130, 95), t).map((x) => x.flag)).toEqual(['in', 'above']);
    expect(outOfRange(bp(130, 95), t)).toBe(true);
    // Same reading with a different doctor's target is fine.
    expect(outOfRange(bp(130, 95), { dia: { max: 100 } })).toBe(false);
  });
  it('sugar uses fasting or after-food target as recorded', () => {
    const t: Targets = { fasting: { max: 130 }, pp: { max: 180 } };
    const f: Reading = { id: 'a', at: 0, kind: 'sugar', value: 150, when: 'fasting' };
    const p: Reading = { id: 'b', at: 0, kind: 'sugar', value: 150, when: 'pp' };
    expect(outOfRange(f, t)).toBe(true);
    expect(outOfRange(p, t)).toBe(false);
  });
  it('weight', () => {
    expect(outOfRange({ id: 'w', at: 0, kind: 'weight', kg: 61.5 }, { weight: { min: 50, max: 60 } })).toBe(true);
  });
});

describe('input guard (typos only)', () => {
  it('rejects impossible entries and dia >= sys', () => {
    expect(validBp(130, 85)).toBe(true);
    expect(validBp(130, 85, 72)).toBe(true);
    expect(validBp(1300, 85)).toBe(false);
    expect(validBp(85, 130)).toBe(false);
    expect(validBp(130, 85, 0)).toBe(false);
    expect(plausible('weight', 61.5)).toBe(true);
  });
  it('range sanity', () => {
    expect(validRange({ min: 90, max: 140 })).toBe(true);
    expect(validRange({ min: 150, max: 140 })).toBe(false);
    expect(validRange({ max: 140 })).toBe(true);
  });
  it('selects readings by day, oldest first', () => {
    const a = { ...bp(120, 80), id: 'a', at: new Date('2026-12-14T19:00').getTime() };
    const b = { ...bp(130, 85), id: 'b', at: new Date('2026-12-14T08:00').getTime() };
    const c = { ...bp(140, 90), id: 'c', at: new Date('2026-12-12T08:00').getTime() };
    expect(readingsOn([a, b, c], ['2026-12-14']).map((r) => r.id)).toEqual(['b', 'a']);
  });
});
