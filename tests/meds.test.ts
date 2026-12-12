import { describe, it, expect } from 'vitest';
import { adherence, currentSlot, defaultSlot, missedDoses, pillDay, stockDays, stockLeft, tickKey, weekDays, dueDoses } from '../src/core/meds';
import type { Med, Ticks } from '../src/core/types';

const at = (s: string) => new Date(s); // local time
const amlo: Med = { id: 'a', name: 'Amlodipine', dose: '1', slots: ['morning'], perDose: 1, since: '2026-12-01', active: true };
const metf: Med = { id: 'm', name: 'Metformin', dose: '1', slots: ['morning', 'evening'], perDose: 1, since: '2026-12-01', active: true };

describe('time of day', () => {
  it('maps hours to slots, late night counts as the evening before', () => {
    expect(currentSlot(at('2026-12-10T07:00'))).toBe('morning');
    expect(currentSlot(at('2026-12-10T13:00'))).toBe('day');
    expect(currentSlot(at('2026-12-10T20:00'))).toBe('evening');
    expect(currentSlot(at('2026-12-11T01:30'))).toBe('evening');
    expect(pillDay(at('2026-12-11T01:30'))).toBe('2026-12-10');
    expect(pillDay(at('2026-12-11T05:00'))).toBe('2026-12-11');
  });
});

describe('adherence', () => {
  const now = at('2026-12-14T21:00'); // Monday evening, 7th day
  const days = weekDays(now);
  it('two pills a day for 7 days: 14 due', () => {
    expect(days).toHaveLength(7);
    expect(dueDoses([metf], days, now)).toHaveLength(14);
  });
  it('13 of 14 when one evening was skipped', () => {
    const ticks: Ticks = {};
    for (const d of days) {
      ticks[tickKey(d, 'm', 'morning')] = 1;
      if (d !== '2026-12-10') ticks[tickKey(d, 'm', 'evening')] = 1;
    }
    expect(adherence([metf], ticks, days, now)).toEqual({ taken: 13, due: 14 });
    const missed = missedDoses([metf], ticks, days, now);
    expect(missed.map((x) => `${x.day} ${x.slot}`)).toEqual(['2026-12-10 evening']);
  });
  it('future slots of today are not due; the current slot is due but not missed', () => {
    const morning = at('2026-12-14T08:00');
    const d = weekDays(morning);
    const r = adherence([metf], {}, d, morning);
    expect(r.due).toBe(13); // 6 full days x2 + this morning
    const missed = missedDoses([metf], {}, d, morning);
    expect(missed).toHaveLength(12);
  });
  it('medicine started mid-week only counts from its start day', () => {
    const late = { ...amlo, since: '2026-12-12' };
    expect(adherence([late], {}, days, now).due).toBe(3);
  });
  it('stopped medicines are not due', () => {
    expect(adherence([{ ...amlo, active: false }], {}, days, now).due).toBe(0);
  });
});

describe('stock days', () => {
  it('counts down from the last count using ticks after it', () => {
    const med: Med = { ...metf, stock: 30, stockAt: 1000 };
    const ticks: Ticks = {
      [tickKey('2026-12-01', 'm', 'morning')]: 500, // before the count: ignored
      [tickKey('2026-12-02', 'm', 'morning')]: 2000,
      [tickKey('2026-12-02', 'm', 'evening')]: 3000,
      [tickKey('2026-12-02', 'a', 'morning')]: 3000, // other medicine
    };
    expect(stockLeft(med, ticks)).toBe(28);
    expect(stockDays(med, ticks)).toBe(14); // 28 tablets / 2 a day
  });
  it('half-used day rounds down; perDose multiplies', () => {
    expect(stockDays({ ...metf, stock: 7, stockAt: 0 }, {})).toBe(3);
    expect(stockDays({ ...amlo, stock: 10, stockAt: 0, perDose: 2 }, {})).toBe(5);
  });
  it('never negative, null when not counted', () => {
    const t: Ticks = { [tickKey('2026-12-02', 'a', 'morning')]: 5 };
    expect(stockLeft({ ...amlo, stock: 0, stockAt: 0 }, t)).toBe(0);
    expect(stockDays(amlo, {})).toBeNull();
  });
});

describe('first day', () => {
  it('slots already over when the medicine was added are not due, unless she ticked them', () => {
    const added = at('2026-12-14T13:00').getTime();
    const m: Med = { ...metf, since: '2026-12-14', sinceAt: added };
    const night = at('2026-12-14T21:00');
    expect(adherence([m], {}, ['2026-12-14'], night)).toEqual({ taken: 0, due: 1 });
    const t: Ticks = { [tickKey('2026-12-14', 'm', 'morning')]: added + 1 };
    expect(adherence([m], t, ['2026-12-14'], night)).toEqual({ taken: 1, due: 2 });
  });
});

describe('home opens on the right time of day', () => {
  it('now if something is due now, else the next slot with medicine', () => {
    expect(defaultSlot([metf], at('2026-12-14T08:00'))).toBe('morning');
    expect(defaultSlot([metf], at('2026-12-14T13:00'))).toBe('evening');
    expect(defaultSlot([amlo], at('2026-12-14T13:00'))).toBe('day');
  });
});
