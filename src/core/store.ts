// IndexedDB persistence with an in-memory fallback (private mode, sandboxed iframes).
import { openDB, type IDBPDatabase } from 'idb';
import { emptyData, type AppData } from './types';

let dbp: Promise<IDBPDatabase> | null = null;
let memory: AppData | null = null;
export let persistent = true;

function db(): Promise<IDBPDatabase> {
  if (!dbp) {
    dbp = openDB('nadi', 1, {
      upgrade(d) { d.createObjectStore('kv'); },
    });
  }
  return dbp;
}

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

export async function load(): Promise<AppData> {
  try {
    const v = await (await db()).get('kv', 'data');
    return normalize(v);
  } catch {
    persistent = false;
    return memory ?? emptyData();
  }
}

export async function save(data: AppData): Promise<void> {
  memory = data;
  try {
    await (await db()).put('kv', data, 'data');
  } catch {
    persistent = false;
  }
}
