// Pure medicine maths: which doses are due, adherence, missed doses, stock days.
import { adKey, lastDays } from './bsdate';
import { SLOTS, type Med, type Slot, type Ticks } from './types';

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

export function medsFor(meds: Med[], day: string, slot: Slot): Med[] {
  return meds.filter((m) => m.active && m.since <= day && m.slots.includes(slot));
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
      if (beforeAdded(med, day, slot) && ticks[tickKey(day, med.id, slot)] == null) continue;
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
 * Which slot the home screen opens on: now, if anything is due now; otherwise the
 * next slot with medicines today; otherwise the current one.
 */
export function defaultSlot(meds: Med[], now: Date): Slot {
  const day = pillDay(now), cur = currentSlot(now);
  if (medsFor(meds, day, cur).length) return cur;
  const after = SLOTS.slice(SLOTS.indexOf(cur) + 1).find((s) => medsFor(meds, day, s).length);
  return after ?? cur;
}
