// IndexedDB persistence with an in-memory fallback (private mode, sandboxed iframes).
import { openDB, type IDBPDatabase } from 'idb';
import { emptyData, normalize, type AppData } from './types';

export { normalize };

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
