// Weekly summary and the 30-day doctor table, as plain data plus plain text.
// DOM-free: strings come in through a translate function.
import { addDays, fmtBs, lastDays } from './bsdate';
import { adherence, dueDoses, medsFor, missedDoses, pillDay, stockDays, tickKey, type Dose } from './meds';
import { outOfRange, readingDay, readingsOn } from './vitals';
import { SLOTS, type AppData, type Reading, type Slot } from './types';
import { fmtNum, type Lang } from './format';

export type T = (key: string, vars?: Record<string, string | number>) => string;

export interface Week {
  days: string[];
  taken: number;
  due: number;
  missed: Dose[];
  bp: Extract<Reading, { kind: 'bp' }>[];
  sugar: Extract<Reading, { kind: 'sugar' }>[];
  weight: Extract<Reading, { kind: 'weight' }>[];
  low: { name: string; days: number }[];
  anyOff: boolean;
}

export function weekSummary(data: AppData, now: Date): Week {
  const days = lastDays(pillDay(now), 7);
  const { taken, due } = adherence(data.meds, data.ticks, days, now);
  const rs = readingsOn(data.readings, days);
  const low = data.meds
    .filter((m) => m.active)
    .map((m) => ({ name: m.name, days: stockDays(m, data.ticks) }))
    .filter((x): x is { name: string; days: number } => x.days != null && x.days <= 7);
  return {
    days, taken, due,
    missed: missedDoses(data.meds, data.ticks, days, now),
    bp: rs.filter((r): r is Week['bp'][number] => r.kind === 'bp'),
    sugar: rs.filter((r): r is Week['sugar'][number] => r.kind === 'sugar'),
    weight: rs.filter((r): r is Week['weight'][number] => r.kind === 'weight'),
    low,
    anyOff: rs.some((r) => outOfRange(r, data.targets)),
  };
}

export function rangeLabel(days: string[], lang: Lang): string {
  return `${fmtBs(days[0], lang)} – ${fmtBs(days[days.length - 1], lang, true)}`;
}

export function slotOfTime(at: number): Slot {
  const h = new Date(at).getHours();
  return h >= 16 || h < 4 ? 'evening' : h >= 11 ? 'day' : 'morning';
}

/** Plain text that reads well in Viber/WhatsApp. */
export function weekText(data: AppData, w: Week, lang: Lang, t: T): string {
  const n = (v: number, d = 0) => fmtNum(v, lang, d);
  const mark = (r: Reading) => (outOfRange(r, data.targets) ? ' ◆' : '');
  const when = (r: Reading) => `${fmtBs(readingDay(r), lang)} ${t('slot_' + slotOfTime(r.at))}`;
  const L: string[] = [];
  const who = data.settings.elderName.trim();
  L.push(who ? t('shareHeadNamed', { name: who }) : t('shareHead'));
  L.push(rangeLabel(w.days, lang));
  L.push('');
  L.push(`💊 ${t('shareMeds', { taken: n(w.taken), due: n(w.due) })}`);
  for (const d of w.missed) L.push(`   ${t('shareMissed')}: ${fmtBs(d.day, lang)} ${t('slot_' + d.slot)} — ${d.med.name}`);
  L.push('');
  L.push(`❤️ ${t('bp')} (${t('unitMmHg')})`);
  if (!w.bp.length) L.push(`   ${t('shareNone')}`);
  for (const r of w.bp) L.push(`   ${when(r)}: ${n(r.sys)}/${n(r.dia)}` + (r.pulse != null ? ` · ${t('f_pulse')} ${n(r.pulse)}` : '') + mark(r));
  L.push(`🩸 ${t('sugar')} (${t('unitMgdl')})`);
  if (!w.sugar.length) L.push(`   ${t('shareNone')}`);
  for (const r of w.sugar) L.push(`   ${fmtBs(readingDay(r), lang)} ${t('f_' + r.when)}: ${n(r.value)}${mark(r)}`);
  if (w.weight.length) {
    const r = w.weight[w.weight.length - 1];
    L.push(`⚖️ ${t('weight')}: ${n(r.kg, r.kg % 1 ? 1 : 0)} ${t('unitKg')}${mark(r)}`);
  }
  for (const s of w.low) L.push(`⚠️ ${s.days === 0 ? t('stockOut', { name: s.name }) : t('stockSoon', { name: s.name, days: n(s.days) })}`);
  L.push('');
  if (w.anyOff) L.push(`◆ = ${t('outOfRange')} — ${t('showDoctor')}`);
  L.push(t('disclaimer'));
  return L.join('\n');
}

export interface PrintRow {
  day: string;
  slots: Record<Slot, { taken: number; due: number }>;
  bp: string[];
  pulse: string[];
  fasting: string[];
  pp: string[];
  weight: string[];
  off: boolean;
}

/**
 * One row per day for the doctor's page, oldest first. Readings use Western digits,
 * as on her meter and the doctor's chart; each BP carries its time of day (बि/दि/बे).
 * With `trim`, days before the first medicine started (and before any reading) are left out.
 */
export function printRows(data: AppData, now: Date, count: number, opts: { t?: T; trim?: boolean } = {}): PrintRow[] {
  const n = (v: number, d = 0) => fmtNum(v, 'en', d);
  const end = pillDay(now);
  let start = addDays(end, -(count - 1));
  if (opts.trim) {
    const firsts = [...data.meds.map((m) => m.since), ...data.readings.map(readingDay)].sort();
    if (firsts.length && firsts[0] > start) start = firsts[0] > end ? end : firsts[0];
  }
  const short = (s: Slot) => (opts.t ? opts.t('slotShort_' + s) + ' ' : '');
  return lastDays(end, count).filter((d) => d >= start).map((day) => {
    const slots = {} as PrintRow['slots'];
    const due = dueDoses(data.meds, [day], now, data.ticks);
    for (const s of SLOTS) {
      const ds = due.filter((d) => d.slot === s);
      slots[s] = { due: ds.length, taken: ds.filter((d) => data.ticks[tickKey(day, d.med.id, s)] != null).length };
    }
    const rs = readingsOn(data.readings, [day]);
    const m = (r: Reading) => (outOfRange(r, data.targets) ? ' ◆' : '');
    const row: PrintRow = { day, slots, bp: [], pulse: [], fasting: [], pp: [], weight: [], off: false };
    for (const r of rs) {
      if (r.kind === 'bp') { row.bp.push(`${short(slotOfTime(r.at))}${n(r.sys)}/${n(r.dia)}${m(r)}`); if (r.pulse != null) row.pulse.push(n(r.pulse)); }
      if (r.kind === 'sugar') row[r.when].push(n(r.value) + m(r));
      if (r.kind === 'weight') row.weight.push(n(r.kg, r.kg % 1 ? 1 : 0) + m(r));
      if (m(r)) row.off = true;
    }
    return row;
  });
}

export interface DayItem { name: string; slot: Slot; at: number }

/** Today's doses in order, and whether every one of them is ticked. */
export function dayReport(data: AppData, now: Date): { day: string; items: DayItem[]; total: number; done: boolean } {
  const day = pillDay(now);
  const items: DayItem[] = [];
  let total = 0;
  for (const s of SLOTS) for (const m of medsFor(data.meds, day, s)) {
    total++;
    const at = data.ticks[tickKey(day, m.id, s)];
    if (at != null) items.push({ name: m.name, slot: s, at });
  }
  return { day, items, total, done: total > 0 && items.length === total };
}

function clockText(ms: number, lang: Lang): string {
  const d = new Date(ms);
  return fmtNum(d.getHours() % 12 || 12, lang) + ':' + (lang === 'ne' ? fmtNum(d.getMinutes(), 'ne').padStart(2, '०') : String(d.getMinutes()).padStart(2, '0'));
}

/** "आज औषधि खाएँ ✓" message with each tick time, for a one-tap Viber note. */
export function dayText(data: AppData, now: Date, lang: Lang, t: T, dayName: string): string {
  const r = dayReport(data, now);
  const L = [`${t('dailyHead')} ✓`, dayName];
  for (const it of r.items) L.push(`${t('slot_' + it.slot)} ${clockText(it.at, lang)} — ${it.name}`);
  const who = data.settings.elderName.trim();
  if (who) L.push(`— ${who}`);
  L.push(t('disclaimer'));
  return L.join('\n');
}
