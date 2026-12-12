import { describe, it, expect } from 'vitest';
import { weekSummary, weekText, printRows } from '../src/core/summary';
import { tickKey, weekDays } from '../src/core/meds';
import { emptyData, type AppData, type Med } from '../src/core/types';
import { translate, type Key } from '../src/i18n';

const at = (s: string) => new Date(s);
const t = (lang: 'ne' | 'en') => (k: string, v?: Record<string, string | number>) => translate(lang, k as Key, v);
const metf: Med = { id: 'm', name: 'Metformin 500', dose: '1', slots: ['morning', 'evening'], perDose: 1, since: '2026-12-01', active: true, stock: 9, stockAt: 0 };

function diary(): AppData {
  const d = emptyData();
  d.meds = [metf];
  d.settings.elderName = 'लक्ष्मी';
  const now = at('2026-12-14T21:00');
  for (const day of weekDays(now)) {
    d.ticks[tickKey(day, 'm', 'morning')] = 1;
    if (day !== '2026-12-10') d.ticks[tickKey(day, 'm', 'evening')] = 1;
  }
  d.readings.push({ id: 'b', at: at('2026-12-14T08:00').getTime(), kind: 'bp', sys: 130, dia: 85, pulse: 72 });
  d.readings.push({ id: 's', at: at('2026-12-13T07:00').getTime(), kind: 'sugar', value: 140, when: 'fasting' });
  d.targets = { fasting: { max: 130 } };
  return d;
}

describe('weekly card', () => {
  const d = diary();
  const now = at('2026-12-14T21:00');
  const w = weekSummary(d, now);
  it('counts 13 of 14 and lists the missed dose', () => {
    expect([w.taken, w.due]).toEqual([13, 14]);
    expect(w.missed).toHaveLength(1);
    expect(w.anyOff).toBe(true);
  });
  it('Nepali text has the numbers in Devanagari, the marker and the disclaimer', () => {
    const s = weekText(d, w, 'ne', t('ne'));
    expect(s).toContain('लक्ष्मीको यो हप्ता');
    expect(s).toContain('१४ मध्ये १३ पटक');
    expect(s).toContain('१३०/८५');
    expect(s).toContain('१४० ◆');
    expect(s).toContain('यो नम्बर डाक्टरलाई देखाउनुहोला');
    expect(s).toContain('यो डायरी मात्र हो, डाक्टरको सल्लाह होइन');
    expect(s).toContain('Metformin 500 सकियो'); // 9 tablets, 13 ticks since the count
  });
  it('English text', () => {
    const s = weekText(d, w, 'en', t('en'));
    expect(s).toContain('taken 13 of 14 times');
    expect(s).toContain('130/85');
    expect(s).not.toMatch(/[०-९]/);
  });
  it('no marker line when nothing is outside a range', () => {
    const d2 = { ...d, targets: {} };
    const s = weekText(d2, weekSummary(d2, now), 'en', t('en'));
    expect(s).not.toContain('◆');
  });
});

describe('30-day doctor table', () => {
  it('has 30 rows oldest first, with per-slot ticks and readings', () => {
    const rows = printRows(diary(), at('2026-12-14T21:00'), 30);
    expect(rows).toHaveLength(30);
    expect(rows[0].day).toBe('2026-11-15');
    const last = rows[29];
    expect(last.day).toBe('2026-12-14');
    expect(last.slots.morning).toEqual({ taken: 1, due: 1 });
    expect(last.slots.day).toEqual({ taken: 0, due: 0 });
    expect(last.bp).toEqual(['130/85']);
    expect(printRows(diary(), at('2026-12-14T21:00'), 30, { t: t('ne') })[29].bp).toEqual(['बि 130/85']);
    expect(last.pulse).toEqual(['72']);
    expect(rows[28].fasting).toEqual(['140 ◆']);
    expect(rows[28].off).toBe(true);
    expect(rows.find((r) => r.day === '2026-12-10')!.slots.evening).toEqual({ taken: 0, due: 1 });
    expect(rows[0].slots.morning.due).toBe(0); // before the medicine started
  });
  it('trims leading days before the first medicine or reading, in Western digits even in Nepali', () => {
    const rows = printRows(diary(), at('2026-12-14T21:00'), 30, { t: t('ne'), trim: true });
    expect(rows[0].day).toBe('2026-12-01');
    expect(rows).toHaveLength(14);
    expect(rows[13].pulse).toEqual(['72']);
  });
});

describe('daily "took my medicines" note', () => {
  it('is done only when every dose of today is ticked, and lists tick times', async () => {
    const { dayReport, dayText } = await import('../src/core/summary');
    const d = diary();
    const now = at('2026-12-14T21:00');
    expect(dayReport(d, now).done).toBe(true);
    const half = { ...d, ticks: { ...d.ticks } };
    delete half.ticks[tickKey('2026-12-14', 'm', 'evening')];
    expect(dayReport(half, now).done).toBe(false);
    const d2 = { ...d, ticks: { ...d.ticks, [tickKey('2026-12-14', 'm', 'morning')]: at('2026-12-14T07:05').getTime(), [tickKey('2026-12-14', 'm', 'evening')]: at('2026-12-14T20:30').getTime() } };
    const s = dayText(d2, now, 'ne', t('ne'), 'सोमबार');
    expect(s).toContain('आज औषधि खाएँ ✓');
    expect(s).toContain('बिहान ७:०५ — Metformin 500');
    expect(s).toContain('बेलुका ८:३० — Metformin 500');
    expect(s).toContain('यो डायरी मात्र हो, डाक्टरको सल्लाह होइन');
    expect(dayText(d2, now, 'en', t('en'), 'Monday')).toContain('Evening 8:30');
  });
});
