export type Slot = 'morning' | 'day' | 'evening';
export const SLOTS: Slot[] = ['morning', 'day', 'evening'];

export interface Med {
  id: string;
  name: string;
  /** Small JPEG data URL of her own strip, taken by family. */
  photo?: string;
  /** Free text the family writes, e.g. "१ चक्की, खाना पछि". */
  dose: string;
  slots: Slot[];
  /** Tablets used each time it is taken. */
  perDose: number;
  /** Tablets in hand when family last counted, at `stockAt` (ms). Undefined = not counted. */
  stock?: number;
  stockAt?: number;
  /** AD key from which this medicine is expected. */
  since: string;
  /** When it was added (ms). Slots already over on the first day are not counted as due. */
  sinceAt?: number;
  active: boolean;
  /**
   * Schedule changes over time, oldest first, so stopping a medicine or changing its
   * times never rewrites past days. Absent on older data: then since/slots/active apply.
   */
  history?: MedVersion[];
}

export interface MedVersion {
  /** Pill day (AD key) from which this version applies. */
  from: string;
  /** When the change was made (ms). On that day it applies from that time of day on. */
  at?: number;
  slots: Slot[];
  active: boolean;
}

/** key: `${dayKey}|${medId}|${slot}` -> time taken (ms). */
export type Ticks = Record<string, number>;

export type SugarWhen = 'fasting' | 'pp';

export type Reading =
  | { id: string; at: number; kind: 'bp'; sys: number; dia: number; pulse?: number }
  | { id: string; at: number; kind: 'sugar'; value: number; when: SugarWhen }
  | { id: string; at: number; kind: 'weight'; kg: number };

export interface Range { min?: number; max?: number }

/** Targets written by family from the doctor's note. Nothing is shipped by default. */
export interface Targets {
  sys?: Range;
  dia?: Range;
  pulse?: Range;
  fasting?: Range;
  pp?: Range;
  weight?: Range;
}

export interface Settings {
  lang: 'ne' | 'en';
  large: boolean;
  /** Who she sends to, as she calls them: "अन्जु", "छोरी". */
  childName: string;
  elderName: string;
}

export interface AppData {
  v: 1;
  meds: Med[];
  ticks: Ticks;
  readings: Reading[];
  targets: Targets;
  settings: Settings;
}

export function emptyData(): AppData {
  return {
    v: 1,
    meds: [],
    ticks: {},
    readings: [],
    targets: {},
    settings: { lang: 'ne', large: true, childName: '', elderName: '' },
  };
}

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/** Fill in anything missing from older or hand-edited data. */
export function normalize(raw: unknown): AppData {
  const base = emptyData();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<AppData>;
  return {
    v: 1,
    meds: Array.isArray(r.meds) ? r.meds : [],
    ticks: r.ticks && typeof r.ticks === 'object' ? r.ticks : {},
    readings: Array.isArray(r.readings) ? r.readings : [],
    targets: r.targets && typeof r.targets === 'object' ? r.targets : {},
    settings: { ...base.settings, ...(r.settings || {}) },
  };
}
