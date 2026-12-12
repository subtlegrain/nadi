// Readings and range flags. No clinical thresholds live here: the only ranges
// are the ones the family copies from the doctor's note into Targets.
import type { Range, Reading, Targets } from './types';
import { pillDay } from './meds';

export type Flag = 'below' | 'above' | 'in' | 'unset';

export function flag(value: number, range?: Range): Flag {
  if (!range || (range.min == null && range.max == null)) return 'unset';
  if (range.min != null && value < range.min) return 'below';
  if (range.max != null && value > range.max) return 'above';
  return 'in';
}

export type Field = 'sys' | 'dia' | 'pulse' | 'fasting' | 'pp' | 'weight';

export interface FieldFlag { field: Field; value: number; flag: Flag }

export function readingFlags(r: Reading, t: Targets): FieldFlag[] {
  const f = (field: Field, value: number): FieldFlag => ({ field, value, flag: flag(value, t[field]) });
  if (r.kind === 'bp') return [f('sys', r.sys), f('dia', r.dia), ...(r.pulse != null ? [f('pulse', r.pulse)] : [])];
  if (r.kind === 'sugar') return [f(r.when, r.value)];
  return [f('weight', r.kg)];
}

/** True when any value is outside the doctor's range the family entered. */
export function outOfRange(r: Reading, t: Targets): boolean {
  return readingFlags(r, t).some((x) => x.flag === 'below' || x.flag === 'above');
}

/**
 * Typing-mistake guard only (e.g. 1300 instead of 130). These are the limits of
 * what a home meter can show, not medical limits, and they never produce a flag.
 */
export const INPUT_LIMITS: Record<Field, [number, number]> = {
  sys: [40, 300], dia: [20, 200], pulse: [20, 250], fasting: [10, 900], pp: [10, 900], weight: [10, 250],
};

export function plausible(field: Field, v: number): boolean {
  const [lo, hi] = INPUT_LIMITS[field];
  return Number.isFinite(v) && v >= lo && v <= hi;
}

export function validBp(sys: number, dia: number, pulse?: number): boolean {
  return plausible('sys', sys) && plausible('dia', dia) && dia < sys && (pulse == null || plausible('pulse', pulse));
}

export function readingDay(r: Reading): string {
  return pillDay(new Date(r.at));
}

export function readingsOn(readings: Reading[], days: string[]): Reading[] {
  const set = new Set(days);
  return readings.filter((r) => set.has(readingDay(r))).sort((a, b) => a.at - b.at);
}

/** Range must make sense when both ends are given. */
export function validRange(r: Range): boolean {
  return r.min == null || r.max == null || r.min <= r.max;
}
