import { describe, it, expect } from 'vitest';
import { adherence, changeSchedule, medsFor, currentSlot, defaultSlot, missedDoses, pillDay, stockDays, stockLeft, tickKey, weekDays, dueDoses } from '../src/core/meds';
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
  it('two pills a day for 7 days: 14 due once all are ticked; today untaken is not due yet', () => {
    expect(days).toHaveLength(7);
    const all: Ticks = {};
    for (const d of days) { all[tickKey(d, 'm', 'morning')] = 1; all[tickKey(d, 'm', 'evening')] = 1; }
    expect(dueDoses([metf], days, now, all)).toHaveLength(14);
    expect(dueDoses([metf], days, now)).toHaveLength(12);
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
  it('today is still open: untaken doses today are neither due nor missed, taken ones count', () => {
    const morning = at('2026-12-14T08:00');
    const d = weekDays(morning);
    expect(adherence([metf], {}, d, morning).due).toBe(12); // 6 full days x2
    expect(missedDoses([metf], {}, d, morning)).toHaveLength(12);
    const t: Ticks = { [tickKey('2026-12-14', 'm', 'morning')]: 1 };
    expect(adherence([metf], t, d, morning)).toEqual({ taken: 1, due: 13 });
  });
  it('at 16:00 the untaken evening dose is not counted missed', () => {
    const four = at('2026-12-14T16:00');
    const t: Ticks = {};
    for (const day of weekDays(four)) { t[tickKey(day, 'm', 'morning')] = 1; if (day !== '2026-12-14') t[tickKey(day, 'm', 'evening')] = 1; }
    expect(missedDoses([metf], t, weekDays(four), four)).toEqual([]);
    expect(adherence([metf], t, weekDays(four), four)).toEqual({ taken: 13, due: 13 });
    // After 04:00 next day it becomes missed.
    const next = at('2026-12-15T04:30');
    expect(missedDoses([metf], t, ['2026-12-14'], next).map((x) => x.slot)).toEqual(['evening']);
  });
  it('medicine started mid-week only counts from its start day', () => {
    const late = { ...amlo, since: '2026-12-12' };
    expect(adherence([late], {}, days, now).due).toBe(2); // 12th, 13th; the 14th is still open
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
    expect(adherence([m], {}, ['2026-12-14'], night)).toEqual({ taken: 0, due: 0 });
    expect(missedDoses([m], {}, ['2026-12-14'], at('2026-12-15T05:00')).map((x) => x.slot)).toEqual(['evening']);
    const t: Ticks = { [tickKey('2026-12-14', 'm', 'morning')]: added + 1 };
    expect(adherence([m], t, ['2026-12-14'], night)).toEqual({ taken: 1, due: 1 });
  });
});

describe('home opens on the right time of day', () => {
  it('opens on the earliest started slot with an untaken pill', () => {
    expect(defaultSlot([metf], at('2026-12-14T08:00'))).toBe('morning');
    // 11:05, morning pill not taken yet: stay on morning, do not let it vanish.
    expect(defaultSlot([metf], at('2026-12-14T11:05'))).toBe('morning');
    const t: Ticks = { [tickKey('2026-12-14', 'm', 'morning')]: 1 };
    // Morning taken, nothing in the afternoon: show what was taken (latest started slot with medicine).
    expect(defaultSlot([metf], at('2026-12-14T11:05'), t)).toBe('morning');
    expect(defaultSlot([metf], at('2026-12-14T16:00'), t)).toBe('evening');
    expect(defaultSlot([amlo], at('2026-12-14T04:30'))).toBe('morning');
    const dayOnly: Med = { ...amlo, slots: ['day'] };
    expect(defaultSlot([dayOnly], at('2026-12-14T05:00'))).toBe('day'); // nothing started yet: first slot with medicine
  });
});

describe('schedule history', () => {
  it('stopping a medicine keeps its past days intact', () => {
    const now = at('2026-12-14T21:00');
    const t: Ticks = {};
    for (const d of weekDays(now)) { t[tickKey(d, 'm', 'morning')] = 1; t[tickKey(d, 'm', 'evening')] = 1; }
    const before = adherence([metf], t, weekDays(now), now);
    const stopped = changeSchedule(metf, { slots: metf.slots, active: false }, at('2026-12-14T21:00'));
    expect(adherence([stopped], t, weekDays(now), now)).toEqual({ taken: 13, due: 13 }); // only tonight's dose drops
    expect(before).toEqual({ taken: 14, due: 14 });
    expect(medsFor([stopped], '2026-12-15', 'morning')).toEqual([]);
    expect(medsFor([stopped], '2026-12-14', 'morning')).toHaveLength(1);
  });
  it('changing slots applies from the change on, earlier days keep the old times', () => {
    const changed = changeSchedule(metf, { slots: ['morning'], active: true }, at('2026-12-10T12:00'));
    expect(medsFor([changed], '2026-12-09', 'evening')).toHaveLength(1);
    expect(medsFor([changed], '2026-12-10', 'evening')).toHaveLength(0);
    expect(medsFor([changed], '2026-12-10', 'morning')).toHaveLength(1);
    expect(medsFor([changed], '2026-12-12', 'evening')).toHaveLength(0);
    expect(changed.history).toHaveLength(2);
  });
  it('no-op edits do not add history', () => {
    expect(changeSchedule(metf, { slots: ['morning', 'evening'], active: true }, at('2026-12-10T12:00')).history).toHaveLength(1);
  });
});
