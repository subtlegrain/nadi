// Pure medicine maths: which doses are due, adherence, missed doses, stock days.
import { adKey, lastDays } from './bsdate';
import { SLOTS, type Med, type MedVersion, type Slot, type Ticks } from './types';

/** Hour each slot starts. A "pill day" runs 04:00 to 03:59 so a late dose still counts as that evening. */
export const SLOT_START: Record<Slot, number> = { morning: 4, day: 11, evening: 16 };
const DAY_START_HOUR = 4;

export function pillDay(now: Date): string {
  return adKey(new Date(now.getTime() - DAY_START_HOUR * 3600_000));
}

export function currentSlot(now: Date): Slot {
  const h = now.getHours();
  if (h >= SLOT_START.evening || h < DAY_START_HOUR) return 'evening';
  if (h >= SLOT_START.day) return 'day';
  return 'morning';
}

export function tickKey(day: string, medId: string, slot: Slot): string {
  return `${day}|${medId}|${slot}`;
}

export function parseTickKey(k: string): { day: string; medId: string; slot: Slot } {
  const [day, medId, slot] = k.split('|');
  return { day, medId, slot: slot as Slot };
}

/** Has this slot of this pill day begun by `now`? */
export function slotStarted(day: string, slot: Slot, now: Date): boolean {
  const today = pillDay(now);
  if (day < today) return true;
  if (day > today) return false;
  const order = SLOTS.indexOf(slot);
  return order <= SLOTS.indexOf(currentSlot(now));
}

export interface Dose { day: string; med: Med; slot: Slot }

export function medHistory(m: Med): MedVersion[] {
  return m.history?.length ? m.history : [{ from: m.since, at: m.sinceAt, slots: m.slots, active: m.active }];
}

/**
 * The schedule in force for this day and slot. The first version covers its whole
 * first day (so a dose taken before setup can still be ticked); a later change made
 * mid-day applies from the slot it was made in, earlier slots keep the old schedule.
 */
export function versionAt(m: Med, day: string, slot: Slot): MedVersion | null {
  const hist = medHistory(m);
  let v: MedVersion | null = null;
  hist.forEach((e, i) => {
    if (e.from < day) v = e;
    else if (e.from === day) {
      if (i === 0 || e.at == null || pillDay(new Date(e.at)) !== day) v = e;
      else if (SLOTS.indexOf(slot) >= SLOTS.indexOf(currentSlot(new Date(e.at)))) v = e;
    }
  });
  return v;
}

export function medsFor(meds: Med[], day: string, slot: Slot): Med[] {
  return meds.filter((m) => {
    const v = versionAt(m, day, slot);
    return !!v && v.active && v.slots.includes(slot);
  });
}

/** Record a schedule change from now on, keeping the past as it was. */
export function changeSchedule(m: Med, next: { slots: Slot[]; active: boolean }, now: Date): Med {
  const day = pillDay(now);
  const cur = medHistory(m);
  const last = cur[cur.length - 1];
  if (last.active === next.active && last.slots.join() === next.slots.join()) return { ...m, ...next, history: cur };
  const entry: MedVersion = { from: day, at: now.getTime(), slots: next.slots, active: next.active };
  return { ...m, ...next, history: [...cur, entry] };
}

/** On the day a medicine is added, slots already over are not held against her (unless ticked). */
function beforeAdded(med: Med, day: string, slot: Slot): boolean {
  if (med.sinceAt == null || day !== med.since) return false;
  const added = new Date(med.sinceAt);
  if (pillDay(added) !== day) return false;
  return SLOTS.indexOf(slot) < SLOTS.indexOf(currentSlot(added));
}

/** Doses that were due on `days` up to `now` (future slots of today excluded). */
export function dueDoses(meds: Med[], days: string[], now: Date, ticks: Ticks = {}): Dose[] {
  const out: Dose[] = [];
  for (const day of days) for (const slot of SLOTS) {
    if (!slotStarted(day, slot, now)) continue;
    for (const med of medsFor(meds, day, slot)) {
      const ticked = ticks[tickKey(day, med.id, slot)] != null;
      if (beforeAdded(med, day, slot) && !ticked) continue;
      // Today is still open: an untaken dose only becomes "missed" once the pill day ends (04:00).
      if (day === pillDay(now) && !ticked) continue;
      out.push({ day, med, slot });
    }
  }
  return out;
}

export function adherence(meds: Med[], ticks: Ticks, days: string[], now: Date): { taken: number; due: number } {
  const due = dueDoses(meds, days, now, ticks);
  const taken = due.filter((d) => ticks[tickKey(d.day, d.med.id, d.slot)] != null).length;
  return { taken, due: due.length };
}

/** Untaken doses whose time has passed. The slot happening now is "due", not "missed". */
export function missedDoses(meds: Med[], ticks: Ticks, days: string[], now: Date): Dose[] {
  const today = pillDay(now), cur = currentSlot(now);
  return dueDoses(meds, days, now, ticks).filter(
    (d) => ticks[tickKey(d.day, d.med.id, d.slot)] == null && !(d.day === today && d.slot === cur),
  );
}

export function weekDays(now: Date): string[] {
  return lastDays(pillDay(now), 7);
}

/** Tablets left: last count minus doses ticked after that count. */
export function stockLeft(med: Med, ticks: Ticks): number | null {
  if (med.stock == null) return null;
  const since = med.stockAt ?? 0;
  let used = 0;
  for (const [k, at] of Object.entries(ticks)) {
    if (at > since && parseTickKey(k).medId === med.id) used += med.perDose || 1;
  }
  return Math.max(0, med.stock - used);
}

/** Whole days of tablets left at the current schedule. null when not counted. */
export function stockDays(med: Med, ticks: Ticks): number | null {
  const left = stockLeft(med, ticks);
  const perDay = (med.perDose || 1) * med.slots.length;
  if (left == null || perDay === 0) return null;
  return Math.floor(left / perDay);
}

/**
 * Which slot the home screen opens on: the earliest slot already started today that
 * still has an untaken pill; else the latest started slot with medicine; else any.
 */
export function defaultSlot(meds: Med[], now: Date, ticks: Ticks = {}): Slot {
  const day = pillDay(now), cur = currentSlot(now);
  const started = SLOTS.slice(0, SLOTS.indexOf(cur) + 1);
  const pending = started.find((s) => medsFor(meds, day, s).some((m) => ticks[tickKey(day, m.id, s)] == null));
  if (pending) return pending;
  return [...started].reverse().find((s) => medsFor(meds, day, s).length) ?? SLOTS.find((s) => medsFor(meds, day, s).length) ?? cur;
}
