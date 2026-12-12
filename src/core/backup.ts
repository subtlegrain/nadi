// Backup as a JSON file (everything, photos included) or a short lz-string code
// (everything except photos) that can be pasted into Viber or shown as a QR.
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { normalize, type AppData } from './types';

const CODE_PREFIX = 'NADI1:';
/** Above this the QR gets too dense for an old phone camera; we say so and offer the file. */
export const QR_MAX_CHARS = 2000;

export function toFile(data: AppData, now = new Date()): string {
  return JSON.stringify({ app: 'nadi', v: 1, exportedAt: now.toISOString(), data }, null, 1);
}

export function withoutPhotos(data: AppData): AppData {
  return { ...data, meds: data.meds.map(({ photo: _p, ...m }) => m) };
}

export function toCode(data: AppData): string {
  return CODE_PREFIX + compressToEncodedURIComponent(JSON.stringify(withoutPhotos(data)));
}

export class BackupError extends Error {}

/** Accepts the file's JSON or a pasted code. Throws BackupError when it is neither. */
export function parseBackup(input: string): AppData {
  const s = input.trim();
  let raw: unknown;
  try {
    if (s.startsWith(CODE_PREFIX)) {
      const json = decompressFromEncodedURIComponent(s.slice(CODE_PREFIX.length).replace(/\s+/g, ''));
      if (!json) throw new BackupError('code');
      raw = JSON.parse(json);
    } else {
      const obj = JSON.parse(s);
      raw = obj && obj.app === 'nadi' ? obj.data : null;
    }
  } catch {
    throw new BackupError('unreadable');
  }
  if (!raw || typeof raw !== 'object' || !Array.isArray((raw as AppData).meds)) throw new BackupError('shape');
  return normalize(raw);
}

/** Restoring from a code keeps photos already on this phone for the same medicines. */
export function keepPhotos(incoming: AppData, current: AppData): AppData {
  const photos = new Map(current.meds.map((m) => [m.id, m.photo]));
  return { ...incoming, meds: incoming.meds.map((m) => (m.photo ? m : { ...m, photo: photos.get(m.id) })) };
}

export function qrAllowed(code: string): boolean {
  return code.length <= QR_MAX_CHARS;
}
